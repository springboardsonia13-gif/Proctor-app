'use client'

import { useState } from 'react'
import type { ProctorConfig } from '../types/proctor'

interface ConsentScreenProps {
  config: ProctorConfig
  onConsent: () => void
}

export default function ConsentScreen({ config, onConsent }: ConsentScreenProps) {
  const [checked, setChecked] = useState(false)

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 bg-[#1a1a2e] border border-[#2a2a4a] rounded-full px-4 py-1.5 mb-6">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-xs font-mono text-amber-400 tracking-widest uppercase">Secure Assessment</span>
          </div>
          <h1 className="text-3xl font-light text-white mb-2 tracking-tight">
            Before you begin
          </h1>
          <p className="text-[#6b7280] text-sm">
            {config.examTitle} · {config.durationMinutes} minutes
          </p>
        </div>

        {/* Data collection notice */}
        <div className="bg-[#111120] border border-[#1e1e3a] rounded-2xl p-6 mb-6">
          <h2 className="text-sm font-medium text-[#9ca3af] uppercase tracking-wider mb-4">
            What we monitor
          </h2>
          <div className="space-y-3">
            {[
              { icon: '📷', label: 'Webcam feed', desc: 'Face presence, gaze direction, and identity verification' },
              { icon: '🎙️', label: 'Microphone', desc: 'Voice activity and ambient sound classification' },
              { icon: '🔒', label: 'All processing is local', desc: 'AI inference runs in your browser — no raw video is sent to servers' },
              { icon: '🗑️', label: 'Data retention', desc: `Session data is retained for ${30} days and can be deleted on request` },
            ].map(item => (
              <div key={item.label} className="flex gap-3">
                <span className="text-lg flex-shrink-0">{item.icon}</span>
                <div>
                  <p className="text-sm font-medium text-white">{item.label}</p>
                  <p className="text-xs text-[#6b7280] mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Compliance */}
        <div className="bg-[#111120] border border-[#1e1e3a] rounded-2xl p-4 mb-6">
          <p className="text-xs text-[#6b7280] leading-relaxed">
            This session is conducted in compliance with <span className="text-[#9ca3af]">GDPR</span>,{' '}
            <span className="text-[#9ca3af]">FERPA</span>, and{' '}
            <span className="text-[#9ca3af]">CCPA</span>. You have the right to request deletion of your session data
            at any time. Keyword spotting does not store a transcript — only match events and timestamps are recorded.
          </p>
        </div>

        {/* Consent checkbox */}
        <label className="flex items-start gap-3 cursor-pointer mb-6 group">
          <div
            onClick={() => setChecked(v => !v)}
            className={`w-5 h-5 rounded border flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
              checked
                ? 'bg-violet-600 border-violet-600'
                : 'bg-transparent border-[#3a3a5a] group-hover:border-violet-700'
            }`}
          >
            {checked && (
              <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            )}
          </div>
          <span className="text-sm text-[#9ca3af] leading-relaxed">
            I understand that this assessment session will be monitored using webcam and microphone. I consent to the
            collection and processing of the described data for integrity verification purposes.
          </span>
        </label>

        {/* CTA */}
        <button
          onClick={onConsent}
          disabled={!checked}
          className={`w-full py-3.5 rounded-xl font-medium text-sm tracking-wide transition-all ${
            checked
              ? 'bg-violet-600 hover:bg-violet-500 text-white cursor-pointer'
              : 'bg-[#1a1a2e] text-[#3a3a5a] cursor-not-allowed'
          }`}
        >
          Begin Assessment →
        </button>

        <p className="text-center text-xs text-[#3a3a5a] mt-4">
          Session ID: {config.sessionId}
        </p>
      </div>
    </div>
  )
}
