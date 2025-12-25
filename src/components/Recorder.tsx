'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { transcribeAudio, cleanAudio, isFillerWord, FILLER_WORDS, Word, CleanedAudio } from '@/lib/audio';

type RecorderState = 'idle' | 'recording' | 'processing' | 'ready';

interface RecorderProps {
  onComplete?: (cleanedAudio: CleanedAudio, transcript: string) => void;
  autoStart?: boolean;
}

export default function Recorder({ onComplete, autoStart = false }: RecorderProps) {
  const [state, setState] = useState<RecorderState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [originalAudioUrl, setOriginalAudioUrl] = useState<string | null>(null);
  const [cleanedAudioUrl, setCleanedAudioUrl] = useState<string | null>(null);
  const [words, setWords] = useState<Word[]>([]);
  const [originalTranscript, setOriginalTranscript] = useState<string>('');
  const [debugInfo, setDebugInfo] = useState<{ transcript: string; firstWords: Word[] } | null>(null);
  const [stats, setStats] = useState<{ saved: number; removed: string[] } | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showShareOptions, setShowShareOptions] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cleanedAudioRef = useRef<CleanedAudio | null>(null);
  const transcriptRef = useRef<string>('');
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const hasAutoStartedRef = useRef(false);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      setRecordingTime(0);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };

      mediaRecorder.start();
      setState('recording');

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } catch (err) {
      setError('Microphone access denied. Tap to retry.');
      console.error(err);
    }
  }, []);

  // Auto-start recording on mount
  useEffect(() => {
    if (autoStart && !hasAutoStartedRef.current) {
      hasAutoStartedRef.current = true;
      startRecording();
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [autoStart, startRecording]);

  const stopRecording = useCallback(async () => {
    const mediaRecorder = mediaRecorderRef.current;
    if (!mediaRecorder || mediaRecorder.state !== 'recording') return;

    // Stop timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setState('processing');

    mediaRecorder.stop();
    mediaRecorder.stream.getTracks().forEach((track) => track.stop());

    await new Promise<void>((resolve) => {
      mediaRecorder.onstop = () => resolve();
    });

    const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });

    try {
      // Transcribe
      const { words: transcribedWords, transcript, _debug } = await transcribeAudio(audioBlob);
      setWords(transcribedWords);
      setOriginalTranscript(transcript);
      if (_debug) setDebugInfo(_debug);

      // Build cleaned transcript by removing filler words from formatted transcript
      // This preserves Deepgram's smart formatting (capitalization, punctuation)
      let cleanedTranscript = transcript;
      FILLER_WORDS.forEach(filler => {
        // Remove filler words with surrounding spaces, handling punctuation
        const patterns = [
          new RegExp(`\\b${filler}\\b,?\\s*`, 'gi'),  // "um, " or "um "
          new RegExp(`\\s+${filler}\\b,?`, 'gi'),      // " um," or " um"
        ];
        patterns.forEach(pattern => {
          cleanedTranscript = cleanedTranscript.replace(pattern, ' ');
        });
      });
      // Clean up extra spaces
      cleanedTranscript = cleanedTranscript.replace(/\s+/g, ' ').trim();
      transcriptRef.current = cleanedTranscript;

      // Clean audio (also returns original as WAV)
      const cleaned = await cleanAudio(audioBlob, transcribedWords);
      cleanedAudioRef.current = cleaned;
      setOriginalAudioUrl(URL.createObjectURL(cleaned.originalWav));
      setCleanedAudioUrl(URL.createObjectURL(cleaned.blob));

      const savedPercent = Math.round(
        ((cleaned.originalDuration - cleaned.cleanedDuration) / cleaned.originalDuration) * 100
      );
      setStats({ saved: savedPercent, removed: cleaned.removedFillers });

      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed');
      setState('idle');
    }
  }, []);

  const reset = useCallback(() => {
    if (originalAudioUrl) URL.revokeObjectURL(originalAudioUrl);
    if (cleanedAudioUrl) URL.revokeObjectURL(cleanedAudioUrl);

    setOriginalAudioUrl(null);
    setCleanedAudioUrl(null);
    setWords([]);
    setOriginalTranscript('');
    setStats(null);
    setError(null);
    setState('idle');
    cleanedAudioRef.current = null;
    transcriptRef.current = '';
  }, [originalAudioUrl, cleanedAudioUrl]);

  const shareContent = useCallback(async (type: 'both' | 'audio' | 'text') => {
    if (!cleanedAudioRef.current) return;

    const shareText = `${transcriptRef.current}\n\nSent via VoiceBrief`;

    try {
      if (type === 'text') {
        await navigator.share({ text: shareText });
      } else if (type === 'audio') {
        const cleanedFile = new File(
          [cleanedAudioRef.current.blob],
          'voice-message.wav',
          { type: 'audio/wav' }
        );
        const shareData = { files: [cleanedFile], title: 'Voice Message' };
        if (navigator.canShare && navigator.canShare(shareData)) {
          await navigator.share(shareData);
        } else {
          // Fallback: download the file
          const url = URL.createObjectURL(cleanedAudioRef.current.blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'voice-message.wav';
          a.click();
          URL.revokeObjectURL(url);
        }
      } else {
        // Both audio + text
        const cleanedFile = new File(
          [cleanedAudioRef.current.blob],
          'voice-message.wav',
          { type: 'audio/wav' }
        );
        const shareData = {
          files: [cleanedFile],
          text: shareText,
          title: 'Voice Message',
        };
        if (navigator.canShare && navigator.canShare(shareData)) {
          await navigator.share(shareData);
        } else {
          // Fallback: just share text
          await navigator.share({ text: shareText });
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error('Share failed:', err);
      }
    }

    setShowShareOptions(false);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Full-screen recording view
  if (state === 'recording') {
    return (
      <div
        onClick={stopRecording}
        className="fixed inset-0 bg-red-500 flex flex-col items-center justify-center cursor-pointer animate-pulse"
      >
        <div className="w-32 h-32 rounded-full bg-white/20 flex items-center justify-center mb-8">
          <div className="w-24 h-24 rounded-full bg-white/30 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-white" />
          </div>
        </div>
        <p className="text-white text-6xl font-light mb-4">{formatTime(recordingTime)}</p>
        <p className="text-white/80 text-xl">Tap anywhere to stop</p>
      </div>
    );
  }

  // Full-screen processing view
  if (state === 'processing') {
    return (
      <div className="fixed inset-0 bg-gray-900 flex flex-col items-center justify-center">
        <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mb-8" />
        <p className="text-white text-xl">Processing...</p>
        <p className="text-white/60 mt-2">Cleaning up your message</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      {/* Idle state - show record button */}
      {state === 'idle' && (
        <div className="flex flex-col items-center gap-4 py-12">
          <button
            onClick={startRecording}
            className="w-32 h-32 rounded-full bg-red-500 hover:bg-red-600 text-white text-xl font-medium shadow-lg transition-all active:scale-95"
          >
            Record
          </button>
          <p className="text-white/50">Tap to start recording</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <button
          onClick={startRecording}
          className="w-full p-4 bg-red-500/10 text-red-400 rounded-2xl text-center border border-red-500/20"
        >
          {error}
        </button>
      )}

      {/* Transcript */}
      {originalTranscript && (
        <div className="p-4 bg-white/[0.03] rounded-2xl border border-white/[0.06]">
          <h3 className="font-medium mb-2 text-white">Transcript</h3>
          <p className="text-white/70 leading-relaxed">
            {originalTranscript.split(/\s+/).map((word, i, arr) => {
              const cleanWord = word.toLowerCase().replace(/[.,!?]/g, '');
              const isFiller = FILLER_WORDS.includes(cleanWord);
              return (
                <span key={i}>
                  <span className={isFiller ? 'bg-red-500/20 line-through text-red-400' : ''}>
                    {word}
                  </span>
                  {i < arr.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </p>
        </div>
      )}

      {/* Audio Players */}
      {state === 'ready' && (
        <div className="space-y-4">
          <div className="p-4 bg-white/[0.03] rounded-2xl border border-white/[0.06]">
            <h3 className="font-medium mb-3 text-white/60 text-sm">Original</h3>
            <audio src={originalAudioUrl!} controls className="w-full" />
          </div>

          <div className="p-4 bg-green-500/[0.08] rounded-2xl border border-green-500/20">
            <h3 className="font-medium mb-3 text-green-400 text-sm">Cleaned</h3>
            <audio src={cleanedAudioUrl!} controls className="w-full" />
            {stats && stats.saved > 0 && (
              <p className="text-sm text-green-400/80 mt-3">
                Saved {stats.saved}% time
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={reset}
              className="flex-1 py-4 bg-white/[0.06] hover:bg-white/[0.1] text-white font-medium rounded-2xl transition-all border border-white/[0.06]"
            >
              New Recording
            </button>
            <button
              onClick={() => setShowShareOptions(true)}
              className="flex-1 py-4 bg-white text-black font-semibold rounded-2xl transition-all hover:bg-white/90 active:scale-[0.98]"
            >
              Share
            </button>
          </div>
        </div>
      )}

      {/* Share Options Modal */}
      {showShareOptions && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowShareOptions(false)}
          />
          <div className="relative w-full max-w-sm bg-[#111111] rounded-3xl border border-white/[0.06] shadow-2xl overflow-hidden">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Share as...</h3>
              <div className="space-y-3">
                <button
                  onClick={() => shareContent('both')}
                  className="w-full p-4 bg-white text-black font-medium rounded-2xl transition-all hover:bg-white/90 active:scale-[0.98] flex items-center gap-3"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" x2="12" y1="19" y2="22" />
                  </svg>
                  Audio + Transcript
                </button>
                <button
                  onClick={() => shareContent('audio')}
                  className="w-full p-4 bg-white/[0.06] text-white font-medium rounded-2xl transition-all hover:bg-white/[0.1] border border-white/[0.06] flex items-center gap-3"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" x2="12" y1="19" y2="22" />
                  </svg>
                  Audio Only
                </button>
                <button
                  onClick={() => shareContent('text')}
                  className="w-full p-4 bg-white/[0.06] text-white font-medium rounded-2xl transition-all hover:bg-white/[0.1] border border-white/[0.06] flex items-center gap-3"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                  Transcript Only
                </button>
              </div>
              <button
                onClick={() => setShowShareOptions(false)}
                className="w-full mt-4 py-3 text-white/50 text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}