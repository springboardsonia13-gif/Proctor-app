'use client'

import { useState, useEffect } from 'react'

interface CalibrationWizardProps {
  onComplete: () => void
}

const CALIBRATION_POINTS = [
  { x: '50%', y: '50%', label: 'Center' },
  { x: '10%', y: '10%', label: 'Top-left' },
  { x: '90%', y: '10%', label: 'Top-right' },
  { x: '10%', y: '90%', label: 'Bottom-left' },
  { x: '90%', y: '90%', label: 'Bottom-right' },
]

export default function CalibrationWizard({ onComplete }: CalibrationWizardProps) {
  const [step, setStep] = useState(0)
  const [collecting, setCollecting] = useState(false)
  const [done, setDone] = useState(false)

  const handlePoint = () => {
    setCollecting(true)
    setTimeout(() => {
      setCollecting(false)
      if (step < CALIBRATION_POINTS.length - 1) {
        setStep(s => s + 1)
      } else {
        setDone(true)
        setTimeout(onComplete, 1200)
      }
    }, 1000)
  }

  if (done) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-950/50 border border-emerald-700/50 flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M5 12l5 5L19 7" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-white font-medium">Calibration complete</p>
          <p className="text-[#6b7280] text-sm mt-1">Starting your session...</p>
        </div>
      </div>
    )
  }

  const point = CALIBRATION_POINTS[step]

  return (
    <div className="min-h-screen bg-[#0a0a0f] relative overflow-hidden">
      {/* Instructions */}
      <div className="absolute top-8 left-0 right-0 flex justify-center z-10">
        <div className="bg-[#111120] border border-[#1e1e3a] rounded-xl px-6 py-3">
          <p className="text-white text-sm text-center">
            Gaze calibration — Look directly at the{' '}
            <span className="text-violet-400">dot</span> and click it
          </p>
          <div className="flex justify-center gap-1.5 mt-2">
            {CALIBRATION_POINTS.map((_, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full ${i === step ? 'bg-violet-500' : i < step ? 'bg-emerald-500' : 'bg-[#2a2a4a]'}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Calibration dot */}
      <button
        onClick={handlePoint}
        disabled={collecting}
        style={{ left: point.x, top: point.y }}
        className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-500"
      >
        <div
          className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
            collecting ? 'border-emerald-500 scale-75' : 'border-violet-500 hover:scale-110'
          }`}
        >
          <div
            className={`w-3 h-3 rounded-full transition-all ${
              collecting ? 'bg-emerald-500' : 'bg-violet-600'
            }`}
          />
        </div>
        {!collecting && (
          <div className="absolute inset-0 rounded-full border-2 border-violet-500/30 animate-ping" />
        )}
      </button>

      {/* Step label */}
      <div className="absolute bottom-8 left-0 right-0 text-center">
        <p className="text-[#6b7280] text-sm">
          Point {step + 1} of {CALIBRATION_POINTS.length}: {point.label}
        </p>
      </div>
    </div>
  )
}
