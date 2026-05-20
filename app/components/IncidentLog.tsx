'use client'

import type { Incident } from '../types/proctor'

interface IncidentLogProps {
  incidents: Incident[]
}

const SEVERITY_DOT: Record<string, string> = {
  low: 'bg-amber-400',
  medium: 'bg-orange-400',
  high: 'bg-red-500',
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

export default function IncidentLog({ incidents }: IncidentLogProps) {
  const highCount = incidents.filter(i => i.severity === 'high').length
  const medCount = incidents.filter(i => i.severity === 'medium').length
  const lowCount = incidents.filter(i => i.severity === 'low').length

  return (
    <div className="bg-[#111120] border border-[#1e1e3a] rounded-xl overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#1e1e3a] flex items-center justify-between">
        <span className="text-sm font-medium text-white">Incidents</span>
        <div className="flex items-center gap-3">
          {highCount > 0 && (
            <span className="text-xs font-mono text-red-400">{highCount} HIGH</span>
          )}
          {medCount > 0 && (
            <span className="text-xs font-mono text-orange-400">{medCount} MED</span>
          )}
          {lowCount > 0 && (
            <span className="text-xs font-mono text-amber-400">{lowCount} LOW</span>
          )}
          {incidents.length === 0 && (
            <span className="text-xs text-[#4b5563]">None</span>
          )}
        </div>
      </div>

      {/* List */}
      <div className="overflow-y-auto flex-1 max-h-64">
        {incidents.length === 0 ? (
          <div className="flex items-center justify-center h-20">
            <p className="text-xs text-[#4b5563]">No incidents recorded</p>
          </div>
        ) : (
          incidents.map(incident => (
            <div
              key={incident.id}
              className="px-4 py-2.5 border-b border-[#1e1e3a] last:border-0 flex items-start gap-3 hover:bg-[#161628] transition-colors"
            >
              <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${SEVERITY_DOT[incident.severity]}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-white truncate">
                    {INCIDENT_LABELS[incident.type] ?? incident.type}
                  </p>
                  <span className="text-xs font-mono text-[#4b5563] flex-shrink-0">
                    {new Date(incident.detectedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-[#6b7280] mt-0.5">
                  {incident.source} · {Math.round(incident.confidence * 100)}% confidence
                  {incident.metadata.durationSec ? ` · ${incident.metadata.durationSec}s` : ''}
                  {incident.metadata.faceCount ? ` · ${incident.metadata.faceCount} faces` : ''}
                  {incident.metadata.gazeZone ? ` · ${incident.metadata.gazeZone}` : ''}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
