'use client'

import type { DetectionState } from '../types/proctor'

interface DetectionStatusProps {
  detectionState: DetectionState
}

export default function DetectionStatus({ detectionState }: DetectionStatusProps) {
  const rows = [
    {
      label: 'Face',
      value: !detectionState.facePresent ? 'Not detected' : detectionState.faceCount > 1 ? `${detectionState.faceCount} faces` : 'Detected',
      ok: detectionState.facePresent && detectionState.faceCount <= 1,
    },
    {
      label: 'Gaze',
      value: detectionState.gazeZone,
      ok: detectionState.gazeZone === 'CENTER',
    },
    {
      label: 'Head pose',
      value: `Yaw ${detectionState.headYaw > 0 ? '+' : ''}${detectionState.headYaw}° Pitch ${detectionState.headPitch > 0 ? '+' : ''}${detectionState.headPitch}°`,
      ok: Math.abs(detectionState.headYaw) <= 20 && Math.abs(detectionState.headPitch) <= 15,
    },
    {
      label: 'Lips',
      value: detectionState.lipMoving ? 'Moving' : 'Still',
      ok: !detectionState.lipMoving,
    },
    {
      label: 'Voice',
      value: detectionState.noiseClass,
      ok: detectionState.noiseClass === 'SILENCE' || detectionState.noiseClass === 'AMBIENT',
    },
    {
      label: 'Multiple voices',
      value: detectionState.multipleVoicesDetected ? 'Detected' : 'Clear',
      ok: !detectionState.multipleVoicesDetected,
    },
  ]

  return (
    <div className="bg-[#111120] border border-[#1e1e3a] rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#1e1e3a]">
        <span className="text-sm font-medium text-white">Detection status</span>
      </div>
      <div className="divide-y divide-[#1e1e3a]">
        {rows.map(row => (
          <div key={row.label} className="flex items-center justify-between px-4 py-2.5">
            <span className="text-xs text-[#6b7280]">{row.label}</span>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono ${row.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                {row.value}
              </span>
              <div className={`w-1.5 h-1.5 rounded-full ${row.ok ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
