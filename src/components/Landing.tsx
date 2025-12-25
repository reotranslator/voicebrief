'use client';

import { useState, useEffect } from 'react';

interface LandingProps {
  onGetStarted: () => void;
}

export default function Landing({ onGetStarted }: LandingProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white overflow-hidden relative">
      {/* Subtle grain overlay */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Animated gradient orb */}
      <div
        className={`absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full transition-all duration-[2000ms] ${
          mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        }`}
        style={{
          background: 'radial-gradient(circle, rgba(239,68,68,0.15) 0%, rgba(239,68,68,0.05) 40%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />

      <div className="relative z-10 px-6 pt-16 pb-24 max-w-lg mx-auto">
        {/* Header */}
        <header
          className={`mb-20 transition-all duration-700 delay-100 ${
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            </div>
            <span className="text-lg tracking-tight font-medium">VoiceBrief</span>
          </div>
        </header>

        {/* Hero */}
        <section className="mb-20">
          <h1
            className={`text-[2.75rem] leading-[1.05] font-semibold tracking-[-0.03em] mb-6 transition-all duration-700 delay-200 ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
            style={{ fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif" }}
          >
            Your voice,
            <br />
            <span className="text-red-500">without the noise.</span>
          </h1>

          <p
            className={`text-lg text-white/60 leading-relaxed mb-10 transition-all duration-700 delay-300 ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            Record a voice message. We'll automatically remove the ums, uhs, and awkward pauses. Share the polished result.
          </p>

          {/* Sound wave visualization */}
          <div
            className={`flex items-center justify-center gap-[3px] h-16 mb-10 transition-all duration-700 delay-400 ${
              mounted ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {[...Array(32)].map((_, i) => {
              const baseHeight = Math.sin(i * 0.3) * 20 + 25;
              const animationDelay = i * 0.05;
              return (
                <div
                  key={i}
                  className="w-[3px] rounded-full bg-gradient-to-t from-red-500/40 to-red-500"
                  style={{
                    height: `${baseHeight}px`,
                    animation: mounted ? `wave 1.5s ease-in-out ${animationDelay}s infinite` : 'none',
                  }}
                />
              );
            })}
          </div>

          <button
            onClick={onGetStarted}
            className={`w-full py-4 px-6 bg-white text-black font-semibold rounded-2xl text-lg tracking-tight
              hover:bg-white/90 active:scale-[0.98] transition-all duration-700 delay-500
              ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
          >
            Start Recording
          </button>
        </section>

        {/* Features */}
        <section>
          <h2
            className={`text-xs uppercase tracking-[0.2em] text-white/40 mb-8 transition-all duration-700 delay-600 ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            How it works
          </h2>

          <div className="space-y-6">
            {[
              {
                icon: (
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="12" r="3" fill="currentColor" />
                  </svg>
                ),
                title: 'Record',
                description: 'Tap to record your voice message. Speak naturally.',
              },
              {
                icon: (
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 14h4v7H4zM10 10h4v11h-4zM16 3h4v18h-4z" />
                  </svg>
                ),
                title: 'Clean',
                description: 'AI removes filler words and dead air automatically.',
              },
              {
                icon: (
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" x2="12" y1="2" y2="15" />
                  </svg>
                ),
                title: 'Share',
                description: 'Send the polished audio and transcript anywhere.',
              },
            ].map((feature, i) => (
              <div
                key={feature.title}
                className={`flex gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06]
                  transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
                style={{ transitionDelay: `${700 + i * 100}ms` }}
              >
                <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center flex-shrink-0 text-red-500">
                  {feature.icon}
                </div>
                <div>
                  <h3 className="font-semibold mb-1 tracking-tight">{feature.title}</h3>
                  <p className="text-sm text-white/50 leading-relaxed">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Footer note */}
        <p
          className={`mt-16 text-center text-xs text-white/30 transition-all duration-700 delay-[1000ms] ${
            mounted ? 'opacity-100' : 'opacity-0'
          }`}
        >
          Works offline as an app. Install from your browser menu.
        </p>
      </div>

      <style jsx>{`
        @keyframes wave {
          0%, 100% {
            transform: scaleY(1);
          }
          50% {
            transform: scaleY(0.5);
          }
        }
      `}</style>
    </div>
  );
}
