'use client';

import { useState, useEffect } from 'react';
import Landing from '@/components/Landing';
import Recorder from '@/components/Recorder';
import InstallPrompt from '@/components/InstallPrompt';
import FeedbackButton from '@/components/FeedbackButton';

export default function Home() {
  const [showRecorder, setShowRecorder] = useState(false);
  const [hasVisited, setHasVisited] = useState(false);
  const [showLanding, setShowLanding] = useState(false);

  useEffect(() => {
    // Check if user has visited before
    const visited = localStorage.getItem('voicebrief-visited');
    if (visited) {
      setHasVisited(true);
      setShowRecorder(true);
    }
  }, []);

  const handleGetStarted = () => {
    localStorage.setItem('voicebrief-visited', 'true');
    setShowRecorder(true);
    setShowLanding(false);
  };

  const handleShowLanding = () => {
    setShowLanding(true);
  };

  if (showLanding || (!showRecorder && !hasVisited)) {
    return <Landing onGetStarted={handleGetStarted} />;
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-6 relative">
      {/* Subtle grain overlay */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />

      <div className="max-w-md mx-auto relative z-10">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white tracking-tight">VoiceBrief</h1>
              <p className="text-xs text-white/40">Clean voice messages</p>
            </div>
          </div>

          {/* Info button */}
          <button
            onClick={handleShowLanding}
            className="w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] flex items-center justify-center transition-colors border border-white/[0.06]"
            aria-label="About VoiceBrief"
          >
            <svg className="w-5 h-5 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
          </button>
        </header>

        {/* Quick tips for returning users */}
        <div className="mb-6 p-3 bg-white/[0.03] rounded-xl border border-white/[0.06]">
          <p className="text-xs text-white/50 text-center">
            Tap record, speak naturally. We'll remove the ums and pauses.
          </p>
        </div>

        <Recorder />

        {/* Footer */}
        <footer className="mt-12 text-center">
          <p className="text-xs text-white/20">
            Works offline as an app
          </p>
        </footer>
      </div>

      {/* Install prompt */}
      <InstallPrompt />

      {/* Feedback button */}
      <FeedbackButton />
    </main>
  );
}