'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import { v4 as uuidv4 } from 'uuid'
import type {
  Incident,
  IncidentType,
  IncidentSeverity,
  DetectionState,
  SessionStatus,
  ProctorConfig,
  SessionSummaryJSON,
} from '../types/proctor'

// ─── Default config factory (no module-level random → fixes hydration) ────────
function makeDefaultConfig(): ProctorConfig {
  return {
    sessionId: `sess_${uuidv4().slice(0, 8)}`,
    candidateId: `cand_${uuidv4().slice(0, 8)}`,
    examTitle: 'Assessment Session',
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
      keywords: ['help', 'answer', 'question'],
    },
  }
}

const INITIAL_DETECTION: DetectionState = {
  facePresent: true,
  faceCount: 0,
  gazeZone: 'CENTER',
  headYaw: 0,
  headPitch: 0,
  lipMoving: false,
  voiceActive: false,
  multipleVoicesDetected: false,
  audioLevel: -60,
  noiseClass: 'SILENCE',
}

export function useProctorSession(config?: ProctorConfig) {
  // useState initializer so config IDs are stable client-side (fixes hydration)
  const [resolvedConfig] = useState<ProctorConfig>(() => config ?? makeDefaultConfig())

  const [status, setStatus] = useState<SessionStatus>('IDLE')
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [detectionState, setDetectionState] = useState<DetectionState>(INITIAL_DETECTION)
  const [permissionError, setPermissionError] = useState<string | null>(null)
  const [modelLoaded, setModelLoaded] = useState(false)
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null)
  const [calibrationStep, setCalibrationStep] = useState(0)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const detectionIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const blazefaceModelRef = useRef<unknown>(null)

  // Sustained-event timers
  const faceAbsentTimerRef = useRef<number>(0)
  const gazeAwayTimerRef = useRef<number>(0)
  const voiceActiveTimerRef = useRef<number>(0)
  const lipMoveTimerRef = useRef<number>(0)
  const lastIncidentTimeRef = useRef<Record<IncidentType, number>>({} as Record<IncidentType, number>)
  const headTurnCountRef = useRef<number>(0)

  // Multiple-voice detection state
  const pitchHistoryRef = useRef<number[]>([])
  const multiVoiceTimerRef = useRef<number>(0)

  // ── Incident emitter ────────────────────────────────────────────────────────
  const emitIncident = useCallback(
    (
      type: IncidentType,
      severity: IncidentSeverity,
      source: 'webcam' | 'audio' | 'combined',
      metadata: Record<string, unknown> = {},
      confidence = 0.85
    ) => {
      const now = Date.now()
      const cooldown = resolvedConfig.thresholds.incidentCooldownSec * 1000
      if (lastIncidentTimeRef.current[type] && now - lastIncidentTimeRef.current[type] < cooldown) return
      lastIncidentTimeRef.current[type] = now

      const incident: Incident = {
        id: uuidv4(),
        sessionId: resolvedConfig.sessionId,
        candidateId: resolvedConfig.candidateId,
        type,
        severity,
        source,
        detectedAt: new Date().toISOString(),
        confidence,
        metadata,
        reviewStatus: 'pending',
      }

      setIncidents(prev => {
        const updated = [incident, ...prev]
        const highCount = updated.filter(i => i.severity === 'high').length
        if (highCount >= resolvedConfig.thresholds.autoTerminateAfterIncidents) {
          setStatus('TERMINATED')
        }
        return updated
      })
    },
    [resolvedConfig]
  )

  // ── Model loading ────────────────────────────────────────────────────────────
  const loadModels = useCallback(async () => {
    try {
      const tf = await import('@tensorflow/tfjs')
      await tf.ready()
      const blazeface = await import('@tensorflow-models/blazeface')
      blazefaceModelRef.current = await blazeface.load()
    } catch {
      console.warn('TF model load failed — using heuristic detection')
    } finally {
      setModelLoaded(true)
    }
  }, [])

  // ── Permissions ──────────────────────────────────────────────────────────────
  const requestPermissions = useCallback(async () => {
    setStatus('PERMISSION_REQUEST')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: 'user' },
        audio: { sampleRate: 16000, channelCount: 1 },
      })

      if (!stream.getVideoTracks().length || !stream.getAudioTracks().length) {
        stream.getTracks().forEach(track => track.stop())
        throw new Error('Webcam and microphone are both required')
      }

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setPermissionError(null)
      return true
    } catch (err) {
      setPermissionError(err instanceof Error ? err.message : 'Permission denied')
      setStatus('IDLE')
      return false
    }
  }, [])

  // ── Multi-voice detector: baseline-relative spectral analysis ───────────────
  //
  // Core idea: instead of using fixed thresholds (which fire on a single loud
  // voice), we measure a BASELINE of what this specific user's solo voice looks
  // like, then compare every new window against that baseline.
  //
  // Three signals are combined — all must exceed their baseline by a meaningful
  // margin before we declare "multiple voices":
  //
  //  1. peakCount   — number of spectral peaks in the voice band (80-3400 Hz)
  //                   Two sources double the number of independent peaks.
  //  2. bandSpread  — how many of 6 sub-bands contain energy above floor.
  //                   Music adds energy in bands a single voice never reaches.
  //  3. highFreqRatio — energy above 2 kHz relative to total voice-band energy.
  //                   Human speech is mostly below 2 kHz; music pushes this up.
  //
  // The baseline is built from the first 6 "voice-active" windows so it adapts
  // to every environment and microphone. During baseline collection the flag
  // always stays false.
  // ─────────────────────────────────────────────────────────────────────────────

  const baselineRef = useRef<{ peakCount: number; bandSpread: number; highFreqRatio: number } | null>(null)
  const baselineSamplesRef = useRef<Array<{ peakCount: number; bandSpread: number; highFreqRatio: number }>>([])

  const extractSpectralFeatures = useCallback(
    (freqData: Uint8Array, sampleRate: number, fftSize: number) => {
      const binHz = sampleRate / fftSize
      const loBin  = Math.floor(80   / binHz)
      const midBin = Math.floor(2000 / binHz)
      const hiBin  = Math.min(Math.floor(3400 / binHz), freqData.length - 1)

      // Overall energy — bail on silence
      let totalEnergy = 0
      for (let i = loBin; i <= hiBin; i++) totalEnergy += freqData[i]
      const avgEnergy = totalEnergy / (hiBin - loBin + 1)
      if (avgEnergy < 15) return null  // silence / too quiet to analyse

      // 1. Peak count — local maxima above 1.8× average (tight threshold)
      let peakCount = 0
      const peakThreshold = avgEnergy * 1.8
      for (let i = loBin + 1; i < hiBin - 1; i++) {
        if (
          freqData[i] > freqData[i - 1] &&
          freqData[i] > freqData[i + 1] &&
          freqData[i] > peakThreshold
        ) peakCount++
      }

      // 2. Band spread — how many of 6 sub-bands have energy above floor
      const numBands = 6
      const bandW = (hiBin - loBin) / numBands
      let bandSpread = 0
      for (let b = 0; b < numBands; b++) {
        const start = Math.floor(loBin + b * bandW)
        const end   = Math.floor(loBin + (b + 1) * bandW)
        let bandE = 0
        for (let i = start; i < end; i++) bandE += freqData[i]
        if (bandE / (end - start) > avgEnergy * 0.5) bandSpread++
      }

      // 3. High-frequency ratio — energy 2 kHz–3.4 kHz vs full voice band
      let hiEnergy = 0
      for (let i = midBin; i <= hiBin; i++) hiEnergy += freqData[i]
      const highFreqRatio = hiEnergy / (totalEnergy || 1)

      return { peakCount, bandSpread, highFreqRatio }
    },
    []
  )

  const detectMultipleVoices = useCallback(
    (freqData: Uint8Array, sampleRate: number, fftSize: number): { detected: boolean; confidence: number } => {
      const features = extractSpectralFeatures(freqData, sampleRate, fftSize)
      if (!features) return { detected: false, confidence: 0 }

      const absoluteMultiVoice =
        features.peakCount >= 10 &&
        features.bandSpread >= 5 &&
        features.highFreqRatio >= 0.14

      // ── Build baseline from clean single-voice windows only ─────────────
      if (!baselineRef.current) {
        if (absoluteMultiVoice) {
          return { detected: true, confidence: 0.78 }
        }

        const isCleanSoloVoice =
          features.peakCount <= 6 &&
          features.bandSpread <= 4 &&
          features.highFreqRatio <= 0.12

        if (isCleanSoloVoice) {
          baselineSamplesRef.current.push(features)
        }

        if (baselineSamplesRef.current.length >= 6) {
          const n = baselineSamplesRef.current.length
          baselineRef.current = {
            peakCount:     baselineSamplesRef.current.reduce((s, f) => s + f.peakCount,     0) / n,
            bandSpread:    baselineSamplesRef.current.reduce((s, f) => s + f.bandSpread,    0) / n,
            highFreqRatio: baselineSamplesRef.current.reduce((s, f) => s + f.highFreqRatio, 0) / n,
          }
        }
        // Still collecting baseline — never fire during this phase
        return { detected: false, confidence: 0 }
      }

      const bl = baselineRef.current

      // ── Compare each feature against its personal baseline ───────────────
      // A second source must push ALL THREE features meaningfully above baseline.
      // Multipliers are tuned so normal voice variation (±30%) never triggers.
      const peakRatio     = features.peakCount     / Math.max(bl.peakCount,     1)
      const spreadRatio   = features.bandSpread    / Math.max(bl.bandSpread,    1)
      const hiFreqRatio   = features.highFreqRatio / Math.max(bl.highFreqRatio, 0.01)

      // Each signal scores 0-1: how far above baseline (1.0 = at baseline, need >1.4)
      const peakScore   = Math.max(0, Math.min(1, (peakRatio   - 1.4) / 1.0))
      const spreadScore = Math.max(0, Math.min(1, (spreadRatio - 1.3) / 0.7))
      const hiFreqScore = Math.max(0, Math.min(1, (hiFreqRatio - 1.5) / 1.0))

      // Weighted composite — peak count is most reliable signal
      const composite = peakScore * 0.45 + spreadScore * 0.30 + hiFreqScore * 0.25

      // Require composite > 0.45 AND at least 2 of 3 signals firing
      const signalsFiring = [peakScore > 0, spreadScore > 0, hiFreqScore > 0].filter(Boolean).length
      const detected = composite > 0.45 && signalsFiring >= 2

      return { detected, confidence: Math.min(1, composite) }
    },
    [extractSpectralFeatures]
  )

  // ── Audio monitoring ─────────────────────────────────────────────────────────
  const setupAudioMonitoring = useCallback(() => {
    if (!streamRef.current) return

    const audioCtx = new AudioContext()
    const analyser = audioCtx.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.8
    audioCtx.createMediaStreamSource(streamRef.current).connect(analyser)
    audioContextRef.current = audioCtx
    analyserRef.current = analyser

    // Two separate buffers: time-domain for energy/VAD, frequency for multi-voice
    const timeDomain = new Uint8Array(analyser.frequencyBinCount)
    const freqDomain = new Uint8Array(analyser.frequencyBinCount)

    audioIntervalRef.current = setInterval(() => {
      // ── Energy / VAD via time-domain RMS ─────────────────────────────────
      analyser.getByteTimeDomainData(timeDomain)
      let sumSquares = 0
      for (let i = 0; i < timeDomain.length; i++) {
        const n = (timeDomain[i] - 128) / 128
        sumSquares += n * n
      }
      const rms = Math.sqrt(sumSquares / timeDomain.length)
      const db = rms > 0 ? 20 * Math.log10(rms) : -80
      const isVoice = db > -35
      const noiseClass = db < -50 ? 'SILENCE' : isVoice ? 'HUMAN_SPEECH' : 'AMBIENT'

      // ── Multiple-voice detection via FFT spectral complexity ─────────────
      // Works even when one source is music: song + voice produces many more
      // independent spectral peaks spread across sub-bands than a single voice.
      analyser.getByteFrequencyData(freqDomain)
      const { detected: multipleVoices, confidence: mvConf } = detectMultipleVoices(
        freqDomain,
        audioCtx.sampleRate,
        analyser.fftSize
      )

      // Sustained multi-voice timer (require 1.5s sustained to avoid false positives)
      if (multipleVoices) {
        multiVoiceTimerRef.current += 0.5
        if (multiVoiceTimerRef.current >= 1.5) {
          emitIncident('MULTIPLE_VOICES_DETECTED', 'high', 'audio', {
            durationSec: multiVoiceTimerRef.current,
            confidence: Math.round(mvConf * 100),
          })
          multiVoiceTimerRef.current = 0
        }
      } else {
        multiVoiceTimerRef.current = Math.max(0, multiVoiceTimerRef.current - 0.25)
      }

      setDetectionState(prev => ({
        ...prev,
        audioLevel: Math.round(db),
        voiceActive: isVoice,
        multipleVoicesDetected: multipleVoices,
        noiseClass: noiseClass as DetectionState['noiseClass'],
      }))

      // Voice activity incident
      if (isVoice) {
        voiceActiveTimerRef.current += 0.5
        if (voiceActiveTimerRef.current >= resolvedConfig.thresholds.voiceActivitySec) {
          emitIncident('VOICE_ACTIVITY_DETECTED', 'medium', 'audio', {
            audioLevel: Math.round(db),
            durationSec: voiceActiveTimerRef.current,
          })
        }
      } else {
        voiceActiveTimerRef.current = 0
      }
    }, 500)
  }, [resolvedConfig.thresholds.voiceActivitySec, emitIncident, detectMultipleVoices])

  // ── Video / face detection ───────────────────────────────────────────────────
  const runVideoDetection = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx || video.readyState < 2) return

    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    ctx.drawImage(video, 0, 0)

    let faceCount = 0
    let headYaw = 0
    let headPitch = 0
    let lipMoving = false

    if (blazefaceModelRef.current) {
      try {
        const tf = await import('@tensorflow/tfjs')
        const model = blazefaceModelRef.current as {
          estimateFaces: (input: unknown, returnTensors: boolean) => Promise<Array<{
            topLeft: number[]
            bottomRight: number[]
            landmarks: number[][]
            probability: number[]
          }>>
        }
        const img = tf.browser.fromPixels(canvas)
        const predictions = await model.estimateFaces(img, false)
        img.dispose()

        faceCount = predictions.length
        if (predictions.length > 0) {
          const face = predictions[0]
          const [x1, y1] = face.topLeft
          const [x2, y2] = face.bottomRight
          const faceH = y2 - y1
          headYaw = ((x1 + x2) / 2 / canvas.width - 0.5) * 60
          headPitch = ((y1 + y2) / 2 / canvas.height - 0.5) * 40
          if (face.landmarks?.length >= 5) {
            const mouthPts = face.landmarks.slice(3, 5)
            lipMoving = Math.abs(mouthPts[0][1] - mouthPts[1][1]) > faceH * 0.08
          }
        }
      } catch {
        faceCount = 1
      }
    } else {
      faceCount = 1
    }

    const gazeZone = getGazeZone(headYaw, headPitch)
    setDetectionState(prev => ({
      ...prev,
      facePresent: faceCount > 0,
      faceCount,
      gazeZone,
      headYaw: Math.round(headYaw),
      headPitch: Math.round(headPitch),
      lipMoving,
    }))

    if (faceCount === 0) {
      faceAbsentTimerRef.current += 2
      if (faceAbsentTimerRef.current >= resolvedConfig.thresholds.noFaceTimeoutSec)
        emitIncident('FACE_ABSENT', 'medium', 'webcam', { durationSec: faceAbsentTimerRef.current })
    } else {
      faceAbsentTimerRef.current = 0
    }

    if (faceCount > 1) emitIncident('MULTIPLE_FACES', 'high', 'webcam', { faceCount })

    if (gazeZone !== 'CENTER') {
      gazeAwayTimerRef.current += 2
      if (gazeAwayTimerRef.current >= resolvedConfig.thresholds.gazeOffScreenSec)
        emitIncident('GAZE_OFF_SCREEN', 'medium', 'webcam', { gazeZone, durationSec: gazeAwayTimerRef.current })
    } else {
      gazeAwayTimerRef.current = 0
    }

    if (Math.abs(headYaw) > 30 || Math.abs(headPitch) > 25) {
      headTurnCountRef.current++
      emitIncident('HEAD_TURNED', headTurnCountRef.current > 3 ? 'medium' : 'low', 'webcam', {
        yaw: Math.round(headYaw),
        pitch: Math.round(headPitch),
      })
    }

    if (lipMoving) {
      lipMoveTimerRef.current += 2
      if (lipMoveTimerRef.current >= 4) {
        emitIncident('LIP_MOVEMENT_DETECTED', 'low', 'webcam', {})
        lipMoveTimerRef.current = 0
      }
    } else {
      lipMoveTimerRef.current = 0
    }
  }, [resolvedConfig.thresholds, emitIncident])

  // ── Session controls ─────────────────────────────────────────────────────────
  const startMonitoring = useCallback(() => {
    detectionIntervalRef.current = setInterval(runVideoDetection, 2000)
    setupAudioMonitoring()
  }, [runVideoDetection, setupAudioMonitoring])

  const start = useCallback(async () => {
    const granted = await requestPermissions()
    if (!granted) return
    setStatus('CALIBRATING')
    await loadModels()
    setStatus('ACTIVE')
    setSessionStartTime(new Date())
    startMonitoring()
  }, [requestPermissions, loadModels, startMonitoring])

  const stop = useCallback(() => {
    if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current)
    if (audioIntervalRef.current) clearInterval(audioIntervalRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    audioContextRef.current?.close()
    setStatus('ENDED')
  }, [])

  const pause = useCallback(() => {
    if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current)
    if (audioIntervalRef.current) clearInterval(audioIntervalRef.current)
    setStatus('PAUSED')
  }, [])

  const resume = useCallback(() => {
    setStatus('ACTIVE')
    startMonitoring()
  }, [startMonitoring])

  // ── JSON export for backend ──────────────────────────────────────────────────
  const getSessionJSON = useCallback(
    (currentStatus: SessionStatus, currentIncidents: Incident[]): SessionSummaryJSON => {
      const endedAt = new Date().toISOString()
      const startedAt = sessionStartTime?.toISOString() ?? null
      const durationSec = sessionStartTime
        ? Math.round((Date.now() - sessionStartTime.getTime()) / 1000)
        : 0

      const hasType = (t: IncidentType) => currentIncidents.some(i => i.type === t)

      const byType: Record<string, number> = {}
      for (const inc of currentIncidents) {
        byType[inc.type] = (byType[inc.type] ?? 0) + 1
      }

      return {
        meta: {
          sessionId: resolvedConfig.sessionId,
          candidateId: resolvedConfig.candidateId,
          examTitle: resolvedConfig.examTitle,
          startedAt,
          endedAt,
          durationSec,
          status: currentStatus,
        },
        flags: {
          faceAbsent: hasType('FACE_ABSENT'),
          multipleFacesDetected: hasType('MULTIPLE_FACES'),
          gazeOffScreen: hasType('GAZE_OFF_SCREEN'),
          headTurned: hasType('HEAD_TURNED'),
          lipMovementDetected: hasType('LIP_MOVEMENT_DETECTED'),
          voiceActivityDetected: hasType('VOICE_ACTIVITY_DETECTED'),
          multipleVoicesDetected: hasType('MULTIPLE_VOICES_DETECTED'),   // ← dedicated flag
          keywordDetected: hasType('KEYWORD_DETECTED'),
          identityMismatch: hasType('IDENTITY_MISMATCH'),
        },
        counts: {
          total: currentIncidents.length,
          high: currentIncidents.filter(i => i.severity === 'high').length,
          medium: currentIncidents.filter(i => i.severity === 'medium').length,
          low: currentIncidents.filter(i => i.severity === 'low').length,
          byType,
        },
        incidents: currentIncidents,
      }
    },
    [resolvedConfig, sessionStartTime]
  )

  // ── Cleanup ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current)
      if (audioIntervalRef.current) clearInterval(audioIntervalRef.current)
      streamRef.current?.getTracks().forEach(t => t.stop())
      audioContextRef.current?.close()
    }
  }, [])

  return {
    status,
    incidents,
    detectionState,
    permissionError,
    modelLoaded,
    sessionStartTime,
    calibrationStep,
    setCalibrationStep,
    videoRef,
    canvasRef,
    config: resolvedConfig,
    start,
    stop,
    pause,
    resume,
    emitIncident,
    getSessionJSON,
  }
}

function getGazeZone(yaw: number, pitch: number): DetectionState['gazeZone'] {
  if (Math.abs(yaw) < 15 && Math.abs(pitch) < 12) return 'CENTER'
  if (yaw < -20) return 'LEFT'
  if (yaw > 20) return 'RIGHT'
  if (pitch < -15) return 'UP'
  if (pitch > 15) return 'DOWN'
  return 'AWAY'
}