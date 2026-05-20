export type SessionStatus =
  | 'IDLE'
  | 'PERMISSION_REQUEST'
  | 'CALIBRATING'
  | 'ACTIVE'
  | 'PAUSED'
  | 'ENDED'
  | 'TERMINATED'

export type IncidentType =
  | 'FACE_ABSENT'
  | 'MULTIPLE_FACES'
  | 'GAZE_OFF_SCREEN'
  | 'HEAD_TURNED'
  | 'LIP_MOVEMENT_DETECTED'
  | 'IDENTITY_MISMATCH'
  | 'VOICE_ACTIVITY_DETECTED'
  | 'MULTIPLE_VOICES_DETECTED'
  | 'KEYWORD_DETECTED'
  | 'COMBINED_LIP_AND_VOICE'

export type IncidentSeverity = 'low' | 'medium' | 'high'
export type IncidentSource = 'webcam' | 'audio' | 'combined'
export type ReviewStatus = 'pending' | 'confirmed' | 'dismissed'

export interface Incident {
  id: string
  sessionId: string
  candidateId: string
  type: IncidentType
  severity: IncidentSeverity
  source: IncidentSource
  detectedAt: string
  durationSec?: number
  confidence: number
  metadata: Record<string, unknown>
  mediaRef?: string
  reviewStatus: ReviewStatus
}

export interface DetectionState {
  facePresent: boolean
  faceCount: number
  gazeZone: 'CENTER' | 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | 'AWAY'
  headYaw: number
  headPitch: number
  lipMoving: boolean
  voiceActive: boolean
  multipleVoicesDetected: boolean   // true when >1 distinct voice detected in window
  audioLevel: number
  noiseClass: 'SILENCE' | 'AMBIENT' | 'HUMAN_SPEECH' | 'UNKNOWN'
}

// ─── Structured JSON output for backend team ─────────────────────────────────

export interface SessionSummaryJSON {
  meta: {
    sessionId: string
    candidateId: string
    examTitle: string
    startedAt: string | null
    endedAt: string
    durationSec: number
    status: SessionStatus
  }
  flags: {
    faceAbsent: boolean
    multipleFacesDetected: boolean
    gazeOffScreen: boolean
    headTurned: boolean
    lipMovementDetected: boolean
    voiceActivityDetected: boolean
    multipleVoicesDetected: boolean   // dedicated flag as requested
    keywordDetected: boolean
    identityMismatch: boolean
  }
  counts: {
    total: number
    high: number
    medium: number
    low: number
    byType: Record<string, number>
  }
  incidents: Incident[]
}

export interface SessionReport {
  sessionId: string
  candidateId: string
  startedAt: string
  endedAt: string
  incidents: Incident[]
  detectionTimeline: Array<{ timestamp: string; state: Partial<DetectionState> }>
}

export interface ProctorConfig {
  sessionId: string
  candidateId: string
  examTitle: string
  durationMinutes: number
  thresholds: {
    noFaceTimeoutSec: number
    gazeOffScreenSec: number
    voiceActivitySec: number
    incidentCooldownSec: number
    autoTerminateAfterIncidents: number
  }
  detections: {
    facePresence: boolean
    multipleFaces: boolean
    gazeTracking: boolean
    headPose: boolean
    lipMovement: boolean
    voiceActivity: boolean
    multipleVoices: boolean
    keywordSpotting: boolean
    keywords: string[]
  }
}
