'use client'

import { useEffect, useState } from 'react'
import { RefObject } from 'react'
import type { DetectionState, Incident, ProctorConfig, SessionStatus } from '../types/proctor'
import WebcamPreview from './WebcamPreview'
import AudioMeter from './AudioMeter'
import DetectionStatus from './DetectionStatus'
import IncidentLog from './IncidentLog'
import IncidentBanner from './IncidentBanner'

interface ActiveSessionProps {
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  detectionState: DetectionState
  incidents: Incident[]
  config: ProctorConfig
  sessionStartTime: Date | null
  status: SessionStatus
  onPause: () => void
  onResume: () => void
  onEnd: () => void
}

export default function ActiveSession({
  videoRef,
  canvasRef,
  detectionState,
  incidents,
  config,
  sessionStartTime,
  status,
  onPause,
  onResume,
  onEnd,
}: ActiveSessionProps) {
  const [elapsed, setElapsed] = useState(0)
  const [showEndConfirm, setShowEndConfirm] = useState(false)

  useEffect(() => {
    if (!sessionStartTime || status !== 'ACTIVE') return
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - sessionStartTime.getTime()) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [sessionStartTime, status])

  const totalSec = config.durationMinutes * 60
  const remaining = Math.max(0, totalSec - elapsed)
  const progress = Math.min(1, elapsed / totalSec)

  const fmt = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const highIncidents = incidents.filter(i => i.severity === 'high').length

  return (
    <>
      <IncidentBanner incidents={incidents} />

      <div className="min-h-screen bg-[#0a0a0f] flex flex-col">
        {/* Top bar */}
        <header className="border-b border-[#1e1e3a] px-6 py-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {status === 'ACTIVE' && (
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              )}
              {status === 'PAUSED' && (
                <div className="w-2 h-2 rounded-full bg-amber-400" />
              )}
              <span className="text-sm font-medium text-white">{config.examTitle}</span>
            </div>
            <span className="text-xs text-[#4b5563] font-mono">{config.sessionId}</span>
          </div>

          {/* Timer */}
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className={`text-lg font-mono font-light ${remaining < 300 ? 'text-red-400' : 'text-white'}`}>
                {fmt(remaining)}
              </div>
              <div className="text-xs text-[#4b5563]">remaining</div>
            </div>

            {/* Progress bar */}
            <div className="w-32 h-1.5 bg-[#1e1e3a] rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-600 rounded-full transition-all duration-1000"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {highIncidents > 0 && (
              <div className="flex items-center gap-1.5 bg-red-950/40 border border-red-800/50 rounded-full px-3 py-1">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                <span className="text-xs text-red-400 font-mono">{highIncidents} HIGH</span>
              </div>
            )}
            {status === 'ACTIVE' ? (
              <button
                onClick={onPause}
                className="px-3 py-1.5 bg-[#1a1a2e] hover:bg-[#1e1e3a] border border-[#2a2a4a] text-[#9ca3af] rounded-lg text-xs font-medium transition-all"
              >
                Pause
              </button>
            ) : (
              <button
                onClick={onResume}
                className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-medium transition-all"
              >
                Resume
              </button>
            )}
            <button
              onClick={() => setShowEndConfirm(true)}
              className="px-3 py-1.5 bg-[#1a1a2e] hover:bg-red-950/50 border border-[#2a2a4a] hover:border-red-800/50 text-[#9ca3af] hover:text-red-400 rounded-lg text-xs font-medium transition-all"
            >
              End session
            </button>
          </div>
        </header>

        {/* Main content */}
        <div className="flex flex-1 gap-4 p-4 overflow-hidden">
          {/* Left: webcam + audio */}
          <div className="w-72 flex-shrink-0 flex flex-col gap-4">
            <WebcamPreview
              videoRef={videoRef}
              canvasRef={canvasRef}
              detectionState={detectionState}
              isActive={status === 'ACTIVE'}
            />
            <AudioMeter detectionState={detectionState} />
            <DetectionStatus detectionState={detectionState} />
          </div>

          {/* Center: exam content area */}
          <div className="flex-1 flex flex-col gap-4 min-w-0">
            {/* Exam frame placeholder */}
            <div className="flex-1 bg-[#111120] border border-[#1e1e3a] rounded-2xl overflow-hidden relative">
              {status === 'PAUSED' && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-10">
                  <div className="text-center">
                    <div className="w-14 h-14 rounded-full border border-amber-600/50 bg-amber-950/40 flex items-center justify-center mx-auto mb-3">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <rect x="5" y="3" width="4" height="14" rx="1.5" fill="#f59e0b" />
                        <rect x="11" y="3" width="4" height="14" rx="1.5" fill="#f59e0b" />
                      </svg>
                    </div>
                    <p className="text-amber-400 font-medium text-sm">Session paused</p>
                    <p className="text-[#6b7280] text-xs mt-1">Monitoring is suspended</p>
                  </div>
                </div>
              )}

              {/* Exam content area */}
              <div className="h-full flex flex-col">
                <div className="border-b border-[#1e1e3a] px-6 py-3 flex items-center justify-between">
                  <span className="text-sm text-[#9ca3af]">Exam content</span>
                  <span className="text-xs text-[#4b5563] font-mono">Question 1 of 25</span>
                </div>
                <div className="flex-1 p-6 overflow-y-auto">
                  {/* Sample exam question */}
                  <div className="max-w-2xl">
                    <p className="text-xs text-[#4b5563] font-mono mb-4">QUESTION 1 · MULTIPLE CHOICE · 4 MARKS</p>
                    <h3 className="text-base text-white font-light mb-6 leading-relaxed">
                      Which of the following best describes the primary purpose of a foreign key constraint
                      in a relational database?
                    </h3>
                    <div className="space-y-2.5">
                      {[
                        'It ensures that column values are unique within the table',
                        'It enforces referential integrity between two tables',
                        'It speeds up query execution by creating an index',
                        'It prevents NULL values from being inserted into a column',
                      ].map((opt, i) => (
                        <label
                          key={i}
                          className="flex items-start gap-3 p-3 rounded-xl border border-[#1e1e3a] hover:border-[#2a2a4a] cursor-pointer transition-all group"
                        >
                          <div className="w-5 h-5 rounded-full border border-[#2a2a4a] group-hover:border-violet-700 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all">
                            <span className="text-xs text-[#4b5563] font-mono">{String.fromCharCode(65 + i)}</span>
                          </div>
                          <span className="text-sm text-[#9ca3af] group-hover:text-white transition-colors">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="border-t border-[#1e1e3a] px-6 py-3 flex justify-between items-center">
                  <button className="px-4 py-2 text-xs text-[#6b7280] hover:text-white transition-colors">← Previous</button>
                  <button className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-medium transition-all">Next →</button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: incident log */}
          <div className="w-64 flex-shrink-0">
            <IncidentLog incidents={incidents} />
          </div>
        </div>
      </div>

      {/* End session confirm modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <div className="bg-[#111120] border border-[#1e1e3a] rounded-2xl p-6 w-full max-w-sm">
            <h3 className="text-base font-medium text-white mb-2">End session?</h3>
            <p className="text-sm text-[#6b7280] mb-6">
              This will stop monitoring and generate your proctoring report.
              {incidents.length > 0 && ` ${incidents.length} incident${incidents.length !== 1 ? 's' : ''} will be included.`}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowEndConfirm(false)}
                className="flex-1 py-2.5 bg-[#1a1a2e] border border-[#2a2a4a] text-[#9ca3af] rounded-xl text-sm font-medium hover:bg-[#1e1e3a] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => { setShowEndConfirm(false); onEnd() }}
                className="flex-1 py-2.5 bg-red-900/50 border border-red-700/50 text-red-300 rounded-xl text-sm font-medium hover:bg-red-900 transition-all"
              >
                End session
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
