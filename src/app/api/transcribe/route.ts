import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const apiKey = process.env.DEEPGRAM_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
  }

  try {
    const audioData = await request.arrayBuffer();

    const response = await fetch(
      'https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&filler_words=true&utterances=true',
      {
        method: 'POST',
        headers: {
          'Authorization': `Token ${apiKey}`,
          'Content-Type': 'audio/webm',
        },
        body: audioData,
      }
    );

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json({ error }, { status: response.status });
    }

    const result = await response.json();
    // Add debug info to response
    result._debug = {
      transcript: result.results?.channels?.[0]?.alternatives?.[0]?.transcript,
      firstWords: result.results?.channels?.[0]?.alternatives?.[0]?.words?.slice(0, 8)
    };
    return NextResponse.json(result);
  } catch (error) {
    console.error('Transcription error:', error);
    return NextResponse.json({ error: 'Transcription failed' }, { status: 500 });
  }
}