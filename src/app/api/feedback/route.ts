import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json();

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const timestamp = new Date().toISOString();

    await resend.emails.send({
      from: 'VoiceBrief <feedback@voicebrief.app>',
      to: process.env.FEEDBACK_EMAIL || 'peter@voicebrief.app',
      subject: 'VoiceBrief Feature Suggestion',
      text: `${message.trim()}\n\n---\nSent: ${timestamp}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Feedback error:', error);
    return NextResponse.json({ error: 'Failed to send feedback' }, { status: 500 });
  }
}