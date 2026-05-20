'use client'

import { useEffect, useState } from 'react'
import type { Incident } from '../types/proctor'

interface IncidentBannerProps {
  incidents: Incident[]
}

const INCIDENT_MESSAGES: Record<string, string> = {
  FACE_ABSENT: 'Your face is not visible. Please return to frame.',
  MULTIPLE_FACES: 'Multiple people detected. Only the candidate should be on screen.',
  GAZE_OFF_SCREEN: 'Please keep your eyes on the screen.',
  HEAD_TURNED: 'Please face forward.',
  LIP_MOVEMENT_DETECTED: 'Talking detected. Please remain silent.',
  VOICE_ACTIVITY_DETECTED: 'Voice detected. Please work silently.',
  MULTIPLE_VOICES_DETECTED: 'Multiple voices detected. Please ensure you are alone.',
  KEYWORD_DETECTED: 'Flagged phrase detected.',
  COMBINED_LIP_AND_VOICE: 'Speaking detected. Please work in silence.',
  IDENTITY_MISMATCH: 'Identity could not be verified. A proctor will review.',
}

const SEVERITY_STYLES = {
  low: 'bg-amber-950/60 border-amber-700/50 text-amber-300',
  medium: 'bg-orange-950/60 border-orange-700/50 text-orange-300',
  high: 'bg-red-950/60 border-red-700/50 text-red-300',
}

export default function IncidentBanner({ incidents }: IncidentBannerProps) {
  const [visible, setVisible] = useState<Incident | null>(null)

  useEffect(() => {
    if (incidents.length > 0) {
      setVisible(incidents[0])
      const t = setTimeout(() => setVisible(null), 4000)
      return () => clearTimeout(t)
    }
  }, [incidents[0]?.id])

  if (!visible) return null

  return (
    <div
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 border rounded-xl px-5 py-3 shadow-2xl backdrop-blur-sm transition-all ${SEVERITY_STYLES[visible.severity]}`}
      style={{ minWidth: 320, maxWidth: 480 }}
    >
      <div className="w-2 h-2 rounded-full bg-current flex-shrink-0 animate-pulse" />
      <div>
        <p className="text-sm font-medium">
          {INCIDENT_MESSAGES[visible.type] ?? 'Incident detected'}
        </p>
        <p className="text-xs opacity-60 mt-0.5">
          This has been recorded · {new Date(visible.detectedAt).toLocaleTimeString()}
        </p>
      </div>
      <button
        onClick={() => setVisible(null)}
        className="ml-auto opacity-50 hover:opacity-100 transition-opacity"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}
