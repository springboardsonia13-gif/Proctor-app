'use client'

import { useState, useCallback } from 'react'
import { useProctorSession } from './hooks/useProctorSession'
import ConsentScreen from './components/ConsentScreen'
import PermissionGate from './components/PermissionGate'
import CalibrationWizard from './components/CalibrationWizard'
import ActiveSession from './components/ActiveSession'
import SessionReport from './components/SessionReport'
import LoadingScreen from './components/LoadingScreen'
import type { ProctorConfig } from './types/proctor'

// Factory so IDs are only created client-side → no hydration mismatch
function makeSessionConfig(): ProctorConfig {
  return {
    sessionId: `sess_${Math.random().toString(36).slice(2, 10)}`,
    candidateId: `cand_${Math.random().toString(36).slice(2, 8)}`,
    examTitle: 'Computer Science — Final Assessment',
    durationMinutes: 60,
    thresholds: {
      noFaceTimeoutSec: 10,
      gazeOffScreenSec: 8,
      voiceActivitySec: 5,
      incidentCooldownSec: 30,
      autoTerminateAfterIncidents: 10,
    },
    detections: {
      facePresence: true,
      multipleFaces: true,
      gazeTracking: true,
      headPose: true,
      lipMovement: true,
      voiceActivity: true,
      multipleVoices: true,
      keywordSpotting: false,
      keywords: ['help', 'answer', 'what is the answer'],
    },
  }
}

type AppStage = 'consent' | 'permission' | 'loading_models' | 'calibrating' | 'active' | 'ended' | 'terminated'

export default function Home() {
  const [stage, setStage] = useState<AppStage>('consent')
  const [isRequestingPermission, setIsRequestingPermission] = useState(false)

  // useState initializer: only runs once on client → fixes hydration
  const [sessionConfig] = useState<ProctorConfig>(makeSessionConfig)

  const {
    status,
    incidents,
    detectionState,
    permissionError,
    modelLoaded,
    sessionStartTime,
    videoRef,
    canvasRef,
    config,
    start,
    stop,
    pause,
    resume,
    getSessionJSON,
  } = useProctorSession(sessionConfig)

  const handleConsent = useCallback(() => setStage('permission'), [])

  const handlePermissionRequest = useCallback(async () => {
    setIsRequestingPermission(true)
    setStage('loading_models')
    await start()
    setIsRequestingPermission(false)
    setStage('calibrating')
  }, [start])

  const handleCalibrationComplete = useCallback(() => setStage('active'), [])

  const handleEnd = useCallback(() => {
    stop()
    setStage('ended')
  }, [stop])

  const handleRestart = useCallback(() => window.location.reload(), [])

  switch (stage) {
    case 'consent':
      return <ConsentScreen config={config} onConsent={handleConsent} />

    case 'permission':
      return (
        <PermissionGate
          onRequest={handlePermissionRequest}
          error={permissionError}
          isLoading={isRequestingPermission}
        />
      )

    case 'loading_models':
      return (
        <LoadingScreen
          message="Initialising monitoring"
          submessage={modelLoaded ? 'Models loaded' : 'Loading AI models…'}
        />
      )

    case 'calibrating':
      return <CalibrationWizard onComplete={handleCalibrationComplete} />

    case 'active':
      return (
        <ActiveSession
          videoRef={videoRef}
          canvasRef={canvasRef}
          detectionState={detectionState}
          incidents={incidents}
          config={config}
          sessionStartTime={sessionStartTime}
          status={status}
          onPause={pause}
          onResume={resume}
          onEnd={handleEnd}
        />
      )

    case 'ended':
    case 'terminated':
      return (
        <SessionReport
          incidents={incidents}
          config={config}
          sessionStartTime={sessionStartTime}
          onRestart={handleRestart}
          wasTerminated={stage === 'terminated'}
          status={status}
          getSessionJSON={getSessionJSON}
        />
      )

    default:
      return null
  }
}
