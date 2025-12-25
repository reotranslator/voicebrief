'use client';

import { useState, useEffect } from 'react';

export default function FeedbackButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [isVisible, setIsVisible] = useState(false);

  // Delay showing the button for a smoother page load
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async () => {
    if (!message.trim()) return;

    setStatus('sending');

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.trim() }),
      });

      if (!response.ok) throw new Error('Failed to send');

      setStatus('sent');
      setTimeout(() => {
        setIsOpen(false);
        setMessage('');
        setStatus('idle');
      }, 1500);
    } catch {
      // Fallback to mailto if API fails
      const subject = encodeURIComponent('VoiceBrief Feature Suggestion');
      const body = encodeURIComponent(`Feature Suggestion:\n\n${message}\n\n---\nSent from VoiceBrief App`);
      window.location.href = `mailto:feedback@voicebrief.app?subject=${subject}&body=${body}`;

      setStatus('sent');
      setTimeout(() => {
        setIsOpen(false);
        setMessage('');
        setStatus('idle');
      }, 1500);
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
  };

  const handleClose = () => {
    if (status === 'sending') return;
    setIsOpen(false);
    setMessage('');
    setStatus('idle');
  };

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={handleOpen}
        className={`
          fixed bottom-6 right-6 z-40
          w-14 h-14 rounded-2xl
          bg-gradient-to-br from-white/[0.08] to-white/[0.04]
          backdrop-blur-xl
          border border-white/[0.08]
          flex items-center justify-center
          transition-all duration-500 ease-out
          hover:scale-105 hover:border-white/[0.15]
          active:scale-95
          shadow-[0_8px_32px_rgba(0,0,0,0.4)]
          group
          ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
        aria-label="Suggest a feature"
      >
        {/* Subtle glow pulse */}
        <div className="absolute inset-0 rounded-2xl bg-red-500/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        {/* Icon */}
        <svg
          className="w-6 h-6 text-white/70 group-hover:text-white transition-colors duration-300 relative z-10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      </button>

      {/* Modal overlay */}
      <div
        className={`
          fixed inset-0 z-50
          transition-all duration-300 ease-out
          ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}
        `}
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={handleClose}
        />

        {/* Modal */}
        <div className="absolute inset-0 flex items-end sm:items-center justify-center p-4 sm:p-6">
          <div
            className={`
              relative w-full max-w-[420px]
              bg-[#111111]
              rounded-3xl
              border border-white/[0.06]
              shadow-[0_24px_80px_-12px_rgba(0,0,0,0.8)]
              overflow-hidden
              transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]
              ${isOpen ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'}
            `}
          >
            {/* Ambient glow at top */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[200px] h-[100px] bg-red-500/10 blur-[60px] pointer-events-none" />

            {/* Header */}
            <div className="relative px-6 pt-6 pb-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2
                    className="text-xl font-medium text-white tracking-tight"
                    style={{ fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif" }}
                  >
                    Suggest a Feature
                  </h2>
                  <p className="mt-1.5 text-sm text-white/40">
                    Help shape the future of VoiceBrief
                  </p>
                </div>

                {/* Close button */}
                <button
                  onClick={handleClose}
                  className="
                    -mt-1 -mr-1 w-8 h-8 rounded-xl
                    flex items-center justify-center
                    text-white/30 hover:text-white/60
                    hover:bg-white/[0.06]
                    transition-all duration-200
                  "
                  aria-label="Close"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="relative px-6 pb-4">
              <div className="relative">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="What would make VoiceBrief better for you?"
                  disabled={status !== 'idle'}
                  className="
                    w-full h-36
                    px-4 py-3.5
                    bg-white/[0.03]
                    border border-white/[0.08]
                    rounded-2xl
                    text-[15px] text-white leading-relaxed
                    placeholder:text-white/25
                    resize-none
                    focus:outline-none focus:border-red-500/30 focus:bg-white/[0.04]
                    transition-all duration-300
                    disabled:opacity-50
                  "
                  style={{ fontFamily: "'SF Pro Text', -apple-system, BlinkMacSystemFont, sans-serif" }}
                />

                {/* Character hint */}
                <div className="absolute bottom-3 right-3 text-[11px] text-white/20">
                  {message.length > 0 && `${message.length} chars`}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="relative px-6 pb-6">
              <button
                onClick={handleSubmit}
                disabled={!message.trim() || status !== 'idle'}
                className={`
                  w-full py-3.5 px-6
                  rounded-2xl
                  font-medium text-[15px] tracking-tight
                  transition-all duration-300 ease-out
                  disabled:cursor-not-allowed
                  ${status === 'sent'
                    ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                    : message.trim()
                      ? 'bg-white text-black hover:bg-white/90 active:scale-[0.98] shadow-[0_4px_20px_-4px_rgba(255,255,255,0.3)]'
                      : 'bg-white/[0.06] text-white/30 border border-white/[0.06]'
                  }
                `}
                style={{ fontFamily: "'SF Pro Text', -apple-system, BlinkMacSystemFont, sans-serif" }}
              >
                {status === 'sending' && (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sending...
                  </span>
                )}
                {status === 'sent' && (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Done!
                  </span>
                )}
                {status === 'idle' && 'Send Suggestion'}
              </button>

              {/* Subtle note */}
              <p className="mt-4 text-center text-[11px] text-white/20">
                Your suggestion will be sent directly to us
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}