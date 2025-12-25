export interface Word {
  word: string;
  start: number;
  end: number;
  confidence: number;
}

export interface TranscriptResult {
  words: Word[];
  transcript: string;
}

export interface CleanedAudio {
  blob: Blob;
  originalWav: Blob;
  originalDuration: number;
  cleanedDuration: number;
  removedFillers: string[];
}

// Deepgram's official filler words (with filler_words=true enabled)
// Including common spelling variations
export const FILLER_WORDS = [
  'uh', 'uhh', 'um', 'umm', 'mhmm', 'mm', 'mmm', 'hmm', 'hm',
  'mm-mm', 'uh-uh', 'uh-huh', 'nuh-uh'
];

const PAUSE_THRESHOLD = 0.8; // seconds
const WORD_BUFFER = 0.1; // seconds - buffer around words to avoid clipping
const CROSSFADE_DURATION = 0.05; // seconds - longer crossfade for smoother transitions

export function isFillerWord(word: string): boolean {
  const lower = word.toLowerCase().replace(/[.,!?]/g, '');
  return FILLER_WORDS.includes(lower);
}

interface TranscriptResultWithDebug extends TranscriptResult {
  _debug?: {
    transcript: string;
    firstWords: Word[];
  };
}

export async function transcribeAudio(audioBlob: Blob): Promise<TranscriptResultWithDebug> {
  const response = await fetch('/api/transcribe', {
    method: 'POST',
    body: audioBlob,
  });

  if (!response.ok) {
    throw new Error(`Transcription failed: ${response.status}`);
  }

  const result = await response.json();
  const words = result.results.channels[0].alternatives[0].words;
  const transcript = result.results.channels[0].alternatives[0].transcript;

  return { words, transcript, _debug: result._debug };
}

export async function cleanAudio(
  audioBlob: Blob,
  words: Word[]
): Promise<CleanedAudio> {
  const audioContext = new AudioContext();
  const arrayBuffer = await audioBlob.arrayBuffer();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

  const sampleRate = audioBuffer.sampleRate;
  const originalDuration = audioBuffer.duration;

  // Find segments to keep
  const segmentsToKeep: { start: number; end: number }[] = [];
  const removedFillers: string[] = [];
  let lastEnd = 0;

  words.forEach((word) => {
    const isFiller = isFillerWord(word.word);
    const pauseBefore = word.start - lastEnd;

    if (!isFiller) {
      // Add small pause if there was a big gap
      if (pauseBefore > PAUSE_THRESHOLD && segmentsToKeep.length > 0) {
        const smallPauseStart = word.start - 0.2;
        segmentsToKeep.push({ start: smallPauseStart, end: word.start });
      }

      // Add buffer around words
      const bufferedStart = Math.max(0, word.start - WORD_BUFFER);
      const bufferedEnd = Math.min(originalDuration, word.end + WORD_BUFFER);
      segmentsToKeep.push({ start: bufferedStart, end: bufferedEnd });
    } else {
      removedFillers.push(word.word);
    }

    lastEnd = word.end;
  });

  // Merge overlapping segments
  const mergedSegments = mergeSegments(segmentsToKeep);

  // Calculate new duration
  const cleanedDuration = mergedSegments.reduce(
    (sum, seg) => sum + (seg.end - seg.start),
    0
  );

  // Convert original to WAV for consistent playback
  const originalWav = audioBufferToWav(audioBuffer);

  // If nothing to keep, return original audio
  if (mergedSegments.length === 0 || cleanedDuration < 0.1) {
    await audioContext.close();
    return {
      blob: originalWav,
      originalWav,
      originalDuration,
      cleanedDuration: originalDuration,
      removedFillers,
    };
  }

  // Calculate exact number of samples we'll copy
  let totalSamples = 0;
  mergedSegments.forEach((segment) => {
    const startSample = Math.floor(segment.start * sampleRate);
    const endSample = Math.min(Math.floor(segment.end * sampleRate), audioBuffer.length);
    totalSamples += endSample - startSample;
  });

  // Create buffer with exact size
  const finalBuffer = audioContext.createBuffer(
    audioBuffer.numberOfChannels,
    Math.max(1, totalSamples),
    sampleRate
  );

  // Copy segments with crossfades
  const crossfadeSamples = Math.floor(CROSSFADE_DURATION * sampleRate);
  let writePosition = 0;

  mergedSegments.forEach((segment, segIndex) => {
    const startSample = Math.floor(segment.start * sampleRate);
    const endSample = Math.min(Math.floor(segment.end * sampleRate), audioBuffer.length);
    const length = endSample - startSample;

    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
      const sourceData = audioBuffer.getChannelData(channel);
      const destData = finalBuffer.getChannelData(channel);

      for (let i = 0; i < length && (writePosition + i) < destData.length; i++) {
        let sample = sourceData[startSample + i];

        // Equal-power (cosine) fade in at start of segment (except first)
        if (segIndex > 0 && i < crossfadeSamples) {
          const t = i / crossfadeSamples;
          sample *= Math.sin(t * Math.PI / 2); // 0 to 1 with smooth curve
        }

        // Equal-power (cosine) fade out at end of segment (except last)
        if (segIndex < mergedSegments.length - 1 && i >= length - crossfadeSamples) {
          const t = (length - i) / crossfadeSamples;
          sample *= Math.sin(t * Math.PI / 2); // 1 to 0 with smooth curve
        }

        destData[writePosition + i] = sample;
      }
    }

    writePosition += length;
  });

  // Convert to WAV blob
  const blob = audioBufferToWav(finalBuffer);

  await audioContext.close();

  return {
    blob,
    originalWav,
    originalDuration,
    cleanedDuration,
    removedFillers,
  };
}

function mergeSegments(segments: { start: number; end: number }[]) {
  if (segments.length === 0) return [];

  const sorted = [...segments].sort((a, b) => a.start - b.start);
  const merged = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const current = sorted[i];

    if (current.start <= last.end + 0.05) {
      last.end = Math.max(last.end, current.end);
    } else {
      merged.push(current);
    }
  }

  return merged;
}

function audioBufferToWav(audioBuffer: AudioBuffer): Blob {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;

  const samples = audioBuffer.length;
  const dataSize = samples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Audio data
  const offset = 44;
  for (let i = 0; i < samples; i++) {
    for (let channel = 0; channel < numChannels; channel++) {
      const sample = audioBuffer.getChannelData(channel)[i];
      const intSample = Math.max(-1, Math.min(1, sample)) * 0x7FFF;
      view.setInt16(offset + (i * blockAlign) + (channel * bytesPerSample), intSample, true);
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}