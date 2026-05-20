'use client'

import { RefObject } from 'react'
import type { DetectionState } from '../types/proctor'

interface WebcamPreviewProps {
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  detectionState: DetectionState
  isActive: boolean
}

export default function WebcamPreview({ videoRef, canvasRef, detectionState, isActive }: WebcamPreviewProps) {
  const gazeColor = detectionState.gazeZone === 'CENTER' ? '#10b981' : '#f59e0b'
  const faceColor = !detectionState.facePresent ? '#ef4444' : detectionState.faceCount > 1 ? '#f59e0b' : '#10b981'

  return (
    <div className="relative bg-[#0d0d1a] rounded-2xl overflow-hidden aspect-video border border-[#1e1e3a]">
      {/* Video feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover"
        style={{ transform: 'scaleX(-1)' }}
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Status overlay */}
      {isActive && (
        <>
          {/* Top-left: recording indicator */}
          <div className="absolute top-3 left-3 flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs text-white font-mono">REC</span>
          </div>

          {/* Top-right: face status */}
          <div className="absolute top-3 right-3 flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
            <div className="w-2 h-2 rounded-full" style={{ background: faceColor }} />
            <span className="text-xs text-white font-mono">
              {!detectionState.facePresent
                ? 'NO FACE'
                : detectionState.faceCount > 1
                ? `${detectionState.faceCount} FACES`
                : 'FACE OK'}
            </span>
          </div>

          {/* Bottom: gaze zone */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <div className="flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
              <div className="w-2 h-2 rounded-full" style={{ background: gazeColor }} />
              <span className="text-xs text-white font-mono">GAZE: {detectionState.gazeZone}</span>
            </div>
            <div className="flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
              <span className="text-xs text-white font-mono">
                YAW {detectionState.headYaw > 0 ? '+' : ''}{detectionState.headYaw}°
              </span>
            </div>
          </div>

          {/* Lip movement indicator */}
          {detectionState.lipMoving && (
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-amber-500/80 backdrop-blur-sm rounded-full px-3 py-1">
              <span className="text-xs text-black font-medium">Lip movement detected</span>
            </div>
          )}
        </>
      )}

      {/* No face warning overlay */}
      {isActive && !detectionState.facePresent && (
        <div className="absolute inset-0 border-2 border-red-500/60 animate-pulse rounded-2xl pointer-events-none" />
      )}
    </div>
  )
}
