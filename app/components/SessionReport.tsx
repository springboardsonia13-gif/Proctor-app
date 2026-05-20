'use client'

import { useMemo } from 'react'
import type { Incident, ProctorConfig, SessionStatus, SessionSummaryJSON } from '../types/proctor'

interface SessionReportProps {
  incidents: Incident[]
  config: ProctorConfig
  sessionStartTime: Date | null
  onRestart: () => void
  wasTerminated: boolean
  status: SessionStatus
  getSessionJSON: (status: SessionStatus, incidents: Incident[]) => SessionSummaryJSON
}

const INCIDENT_LABELS: Record<string, string> = {
  FACE_ABSENT: 'Face absent',
  MULTIPLE_FACES: 'Multiple faces',
  GAZE_OFF_SCREEN: 'Gaze off screen',
  HEAD_TURNED: 'Head turned',
  LIP_MOVEMENT_DETECTED: 'Lip movement',
  VOICE_ACTIVITY_DETECTED: 'Voice activity',
  MULTIPLE_VOICES_DETECTED: 'Multiple voices',
  KEYWORD_DETECTED: 'Keyword detected',
  COMBINED_LIP_AND_VOICE: 'Speaking detected',
  IDENTITY_MISMATCH: 'Identity mismatch',
}

export default function SessionReport({
  incidents,
  config,
  sessionStartTime,
  onRestart,
  wasTerminated,
  status,
  getSessionJSON,
}: SessionReportProps) {
  const jsonPayload = useMemo(
    () => getSessionJSON(status, incidents),
    [getSessionJSON, status, incidents]
  )

  const duration = sessionStartTime
    ? Math.round((Date.now() - sessionStartTime.getTime()) / 1000)
    : 0

  const riskScore = Math.min(
    100,
    jsonPayload.counts.high * 15 + jsonPayload.counts.medium * 5 + jsonPayload.counts.low * 2
  )
  const riskLabel = riskScore < 20 ? 'Low' : riskScore < 50 ? 'Medium' : 'High'
  const riskColor = riskScore < 20 ? 'text-emerald-400' : riskScore < 50 ? 'text-amber-400' : 'text-red-400'

  const downloadJSON = () => {
    const blob = new Blob([JSON.stringify(jsonPayload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `proctor-report-${config.sessionId}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const copyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(jsonPayload, null, 2))
  }

  const grouped = incidents.reduce<Record<string, number>>((acc, i) => {
    acc[i.type] = (acc[i.type] || 0) + 1
    return acc
  }, {})

  return (
    <div className="min-h-screen bg-[#0a0a0f] p-6 overflow-y-auto">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className={`inline-flex items-center gap-2 border rounded-full px-4 py-1.5 mb-4 ${
            wasTerminated
              ? 'bg-red-950/40 border-red-800/50 text-red-400'
              : 'bg-emerald-950/40 border-emerald-800/50 text-emerald-400'
          }`}>
            <div className="w-2 h-2 rounded-full bg-current" />
            <span className="text-xs font-mono tracking-widest uppercase">
              {wasTerminated ? 'Session Terminated' : 'Session Complete'}
            </span>
          </div>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-light text-white mb-1">Proctoring Report</h1>
              <p className="text-[#6b7280] text-sm">{config.examTitle} · {config.sessionId}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={copyJSON}
                className="px-4 py-2 bg-[#1a1a2e] hover:bg-[#1e1e3a] border border-[#2a2a4a] text-[#9ca3af] rounded-lg text-xs font-medium transition-all"
              >
                Copy JSON
              </button>
              <button
                onClick={downloadJSON}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-medium transition-all"
              >
                ↓ Download JSON
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Duration', value: `${Math.floor(duration / 60)}m ${duration % 60}s` },
            { label: 'Total incidents', value: incidents.length.toString() },
            { label: 'Risk score', value: `${riskScore}%`, extra: riskLabel, extraColor: riskColor },
            { label: 'High severity', value: jsonPayload.counts.high.toString(), extra: jsonPayload.counts.high > 0 ? 'Review required' : 'None', extraColor: jsonPayload.counts.high > 0 ? 'text-red-400' : 'text-emerald-400' },
          ].map(stat => (
            <div key={stat.label} className="bg-[#111120] border border-[#1e1e3a] rounded-xl p-4">
              <p className="text-xs text-[#6b7280] mb-1">{stat.label}</p>
              <p className="text-xl font-light text-white">{stat.value}</p>
              {stat.extra && <p className={`text-xs mt-0.5 ${stat.extraColor}`}>{stat.extra}</p>}
            </div>
          ))}
        </div>

        {/* Flags grid — the boolean flags the backend cares about */}
        <div className="bg-[#111120] border border-[#1e1e3a] rounded-xl p-4 mb-6">
          <h2 className="text-sm font-medium text-white mb-3">
            Detection flags
            <span className="ml-2 text-xs font-normal text-[#4b5563]">returned in JSON for backend</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {(Object.entries(jsonPayload.flags) as [string, boolean][]).map(([key, value]) => {
              const label = key
                .replace(/([A-Z])/g, ' $1')
                .replace(/^./, s => s.toUpperCase())
              return (
                <div
                  key={key}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                    value
                      ? 'bg-red-950/30 border-red-800/40'
                      : 'bg-[#0d0d1a] border-[#1e1e3a]'
                  }`}
                >
                  <span className="text-xs text-[#9ca3af]">{label}</span>
                  <span className={`text-xs font-mono font-medium ${value ? 'text-red-400' : 'text-emerald-500'}`}>
                    {value ? 'true' : 'false'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {/* Breakdown */}
          <div className="bg-[#111120] border border-[#1e1e3a] rounded-xl p-4">
            <h2 className="text-sm font-medium text-white mb-3">Incident breakdown</h2>
            <div className="space-y-2">
              {Object.entries(grouped).map(([type, count]) => {
                const typeIncs = incidents.filter(i => i.type === type)
                const maxSev = typeIncs.some(i => i.severity === 'high') ? 'high'
                  : typeIncs.some(i => i.severity === 'medium') ? 'medium' : 'low'
                const sevColor = maxSev === 'high'
                  ? 'text-red-400 bg-red-950/40'
                  : maxSev === 'medium'
                  ? 'text-orange-400 bg-orange-950/40'
                  : 'text-amber-400 bg-amber-950/40'
                return (
                  <div key={type} className="flex items-center justify-between">
                    <span className="text-sm text-[#9ca3af]">{INCIDENT_LABELS[type] ?? type}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${sevColor}`}>{maxSev}</span>
                      <span className="text-sm font-mono text-white w-6 text-right">{count}×</span>
                    </div>
                  </div>
                )
              })}
              {Object.keys(grouped).length === 0 && (
                <p className="text-sm text-[#4b5563] text-center py-2">No incidents — clean session</p>
              )}
            </div>
          </div>

          {/* Verdict */}
          <div className="bg-[#111120] border border-[#1e1e3a] rounded-xl p-4">
            <h2 className="text-sm font-medium text-white mb-3">Automated assessment</h2>
            <p className="text-sm text-[#9ca3af] leading-relaxed">
              {incidents.length === 0
                ? 'No integrity concerns detected. The candidate maintained consistent eye contact, remained in frame, and worked silently.'
                : jsonPayload.counts.high > 2
                ? 'Multiple high-severity incidents require human review before results can be released.'
                : 'Minor irregularities detected. A proctor should review flagged segments before finalising.'}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${incidents.length === 0 ? 'bg-emerald-500' : jsonPayload.counts.high > 2 ? 'bg-red-500' : 'bg-amber-400'}`} />
              <span className={`text-xs font-medium ${incidents.length === 0 ? 'text-emerald-400' : jsonPayload.counts.high > 2 ? 'text-red-400' : 'text-amber-400'}`}>
                {incidents.length === 0 ? 'Approved — no review needed' : jsonPayload.counts.high > 2 ? 'Flagged — human review required' : 'Pending — proctor review recommended'}
              </span>
            </div>
          </div>
        </div>

        {/* JSON preview */}
        <div className="bg-[#0d0d1a] border border-[#1e1e3a] rounded-xl overflow-hidden mb-6">
          <div className="px-4 py-3 border-b border-[#1e1e3a] flex items-center justify-between">
            <span className="text-sm font-medium text-white">JSON payload</span>
            <span className="text-xs text-[#4b5563] font-mono">proctor-report-{config.sessionId}.json</span>
          </div>
          <pre className="p-4 text-xs text-[#9ca3af] font-mono overflow-x-auto max-h-80 overflow-y-auto leading-relaxed">
            {JSON.stringify(jsonPayload, null, 2)}
          </pre>
        </div>

        {/* Incident log */}
        {incidents.length > 0 && (
          <div className="bg-[#111120] border border-[#1e1e3a] rounded-xl overflow-hidden mb-6">
            <div className="px-4 py-3 border-b border-[#1e1e3a]">
              <h2 className="text-sm font-medium text-white">Full incident log</h2>
            </div>
            <div className="divide-y divide-[#1e1e3a] max-h-64 overflow-y-auto">
              {incidents.map(inc => (
                <div key={inc.id} className="px-4 py-2.5 flex items-start gap-3">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-2 ${
                    inc.severity === 'high' ? 'bg-red-500' : inc.severity === 'medium' ? 'bg-orange-400' : 'bg-amber-400'
                  }`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-white">{INCIDENT_LABELS[inc.type] ?? inc.type}</span>
                      <span className="text-xs font-mono text-[#4b5563] flex-shrink-0">
                        {new Date(inc.detectedAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <span className="text-xs text-[#6b7280]">
                      Confidence {Math.round(inc.confidence * 100)}% · {inc.source}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={onRestart}
          className="w-full py-3 bg-[#1a1a2e] hover:bg-[#1e1e3a] border border-[#2a2a4a] text-[#9ca3af] rounded-xl text-sm font-medium transition-all"
        >
          Start new session
        </button>
      </div>
    </div>
  )
}
