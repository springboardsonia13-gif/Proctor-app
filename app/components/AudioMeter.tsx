'use client'

import type { DetectionState } from '../types/proctor'

interface AudioMeterProps {
  detectionState: DetectionState
}

export default function AudioMeter({ detectionState }: AudioMeterProps) {
  const { audioLevel, voiceActive, noiseClass } = detectionState

  // Normalize -80..0 dB to 0..100%
  const normalized = Math.max(0, Math.min(100, ((audioLevel + 80) / 80) * 100))

  const barColor = voiceActive ? '#f59e0b' : noiseClass === 'SILENCE' ? '#374151' : '#10b981'
  const labelColor = voiceActive ? 'text-amber-400' : noiseClass === 'SILENCE' ? 'text-[#4b5563]' : 'text-emerald-400'

  const bars = 20
  const activeBars = Math.round((normalized / 100) * bars)

  return (
    <div className="bg-[#111120] border border-[#1e1e3a] rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1" y="4" width="2" height="6" rx="1" fill={barColor} />
            <rect x="4" y="2" width="2" height="10" rx="1" fill={barColor} />
            <rect x="7" y="5" width="2" height="4" rx="1" fill={barColor} />
            <rect x="10" y="3" width="2" height="8" rx="1" fill={barColor} />
          </svg>
          <span className="text-xs text-[#9ca3af] font-medium">Microphone</span>
        </div>
        <span className={`text-xs font-mono ${labelColor}`}>
          {noiseClass}
        </span>
      </div>

      {/* Bar visualization */}
      <div className="flex gap-0.5 h-6 items-end">
        {Array.from({ length: bars }).map((_, i) => {
          const isActive = i < activeBars
          const height = isActive ? `${40 + Math.random() * 60}%` : '15%'
          return (
            <div
              key={i}
              className="flex-1 rounded-sm transition-all duration-150"
              style={{
                height: isActive ? undefined : '4px',
                minHeight: '4px',
                maxHeight: '24px',
                background: isActive ? barColor : '#1e1e3a',
                transform: isActive ? `scaleY(${0.4 + (i / bars) * 0.6})` : undefined,
              }}
            />
          )
        })}
      </div>

      <div className="flex justify-between mt-2">
        <span className="text-xs font-mono text-[#4b5563]">{Math.round(audioLevel)} dB</span>
        {voiceActive && (
          <span className="text-xs text-amber-400 font-medium animate-pulse">● Voice detected</span>
        )}
      </div>
    </div>
  )
}
