# @yourplatform/proctor

AI-powered exam proctoring system with real-time monitoring for face presence, gaze tracking, voice activity detection, and incident flagging. Built with Next.js, React, TensorFlow, and TypeScript.

## Features

- **Face Detection & Tracking**: Real-time face presence monitoring using BlazeFace
- **Gaze Tracking**: Eye gaze zone detection (center, left, right, up, down)
- **Voice Activity Detection**: Detects speech and monitors audio levels
- **Multiple Voice Detection**: Identifies overlapping speech using spectral analysis
- **Lip Movement Detection**: Monitors for suspicious mouth movement patterns
- **Head Pose Estimation**: Tracks head yaw and pitch angles
- **Incident Logging**: Comprehensive incident tracking with severity levels
- **Session Management**: Full session lifecycle with calibration and reporting
- **Real-time Monitoring**: Continuous detection with configurable thresholds

## Installation

### Via npm

```bash
npm install @yourplatform/proctor
```

### Via yarn

```bash
yarn add @yourplatform/proctor
```

### Via pnpm

```bash
pnpm add @yourplatform/proctor
```

## Quick Start

### 1. Initialize a Session

```typescript
import { useProctorSession } from '@yourplatform/proctor'

const MyProctorApp = () => {
  const session = useProctorSession({
    sessionId: 'exam-123',
    candidateId: 'student-456',
    examTitle: 'Computer Science Final',
    durationMinutes: 60,
    detections: {
      facePresence: true,
      multipleFaces: true,
      gazeTracking: true,
      voiceActivity: true,
      multipleVoices: true,
    },
  })

  return (
    <div>
      <button onClick={() => session.start()}>Start Exam</button>
      <p>Status: {session.status}</p>
    </div>
  )
}
```

### 2. Request Permissions

Users must grant camera and microphone access:

```typescript
<PermissionGate
  onRequest={() => session.start()}
  error={session.permissionError}
  isLoading={false}
/>
```

### 3. Display Active Monitoring

```typescript
{session.status === 'ACTIVE' && (
  <ActiveSession
    videoRef={session.videoRef}
    canvasRef={session.canvasRef}
    detectionState={session.detectionState}
    incidents={session.incidents}
    config={session.config}
    sessionStartTime={session.sessionStartTime}
    status={session.status}
    onPause={session.pause}
    onResume={session.resume}
    onEnd={session.stop}
  />
)}
```

### 4. Export Session Report

```typescript
const report = session.getSessionJSON(session.status, session.incidents)
console.log(report)
// {
//   meta: { sessionId, candidateId, startedAt, endedAt, durationSec, ... },
//   flags: { faceAbsent, multipleFaces, gazeOffScreen, multipleVoicesDetected, ... },
//   counts: { total, high, medium, low, byType },
//   incidents: [ ... ]
// }
```

## API Reference

### `useProctorSession(config?)`

Main hook for session management and detection.

**Parameters:**
- `config?: ProctorConfig` — Optional session configuration (ID, title, thresholds, etc.)

**Returns:**
```typescript
{
  status: SessionStatus                    // 'IDLE' | 'ACTIVE' | 'PAUSED' | 'ENDED'
  incidents: Incident[]                    // Array of detected incidents
  detectionState: DetectionState           // Current detection measurements
  permissionError: string | null           // Permission request errors
  modelLoaded: boolean                     // TensorFlow model load status
  sessionStartTime: Date | null            // Session start timestamp
  videoRef: RefObject<HTMLVideoElement>    // Ref to video element
  canvasRef: RefObject<HTMLCanvasElement>  // Ref to canvas element
  config: ProctorConfig                    // Resolved session config
  
  // Methods
  start(): Promise<void>                   // Start monitoring
  stop(): void                             // Stop session
  pause(): void                            // Pause monitoring
  resume(): void                           // Resume monitoring
  emitIncident(type, severity, source)     // Report incident
  getSessionJSON(status, incidents)        // Export session data
}
```

### Detection Types

**DetectionState:**
```typescript
{
  facePresent: boolean
  faceCount: number
  gazeZone: 'CENTER' | 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | 'AWAY'
  headYaw: number
  headPitch: number
  lipMoving: boolean
  voiceActive: boolean
  multipleVoicesDetected: boolean
  audioLevel: number (dB)
  noiseClass: 'SILENCE' | 'AMBIENT' | 'HUMAN_SPEECH'
}
```

**IncidentType:**
- `FACE_ABSENT` — No face detected for threshold duration
- `MULTIPLE_FACES` — Multiple faces detected
- `GAZE_OFF_SCREEN` — Gaze not centered for threshold duration
- `HEAD_TURNED` — Head rotated beyond threshold
- `LIP_MOVEMENT_DETECTED` — Suspicious mouth movement
- `VOICE_ACTIVITY_DETECTED` — Speech detected during exam
- `MULTIPLE_VOICES_DETECTED` — Overlapping speech detected
- `IDENTITY_MISMATCH` — Potential impersonation
- `KEYWORD_DETECTED` — Configured keywords detected in audio

## Configuration

### ProctorConfig

```typescript
{
  sessionId: string
  candidateId: string
  examTitle: string
  durationMinutes: number
  
  thresholds: {
    noFaceTimeoutSec: 10           // Face absent before incident
    gazeOffScreenSec: 8            // Gaze away before incident
    voiceActivitySec: 5            // Voice active before incident
    incidentCooldownSec: 30        // Min seconds between same incidents
    autoTerminateAfterIncidents: 10 // Auto-terminate after N high incidents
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
    keywords: string[]              // Keywords to detect in audio
  }
}
```

## Development

### Local Setup

```bash
git clone https://github.com/yourplatform/proctor-sdk.git
cd proctor-app
npm install
npm run dev
```

Visit `http://localhost:3000` to see the demo.

### Build

```bash
npm run build
npm start
```

### Linting

```bash
npm run lint
```

## Architecture

- **Detection Pipeline**: Real-time video/audio analysis via Web APIs
- **TensorFlow Integration**: BlazeFace model for efficient face detection
- **State Management**: React hooks for session and detection state
- **Incident Tracking**: Timestamped, confidence-scored incident logging
- **Session Export**: Structured JSON export for backend processing

## Security & Privacy

- Camera/microphone streams processed **locally** — no raw media sent to servers
- Detections computed on client-side only
- Session data sent to backend on completion (no continuous streaming)
- User consent required before accessing devices

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

(Requires getUserMedia, Web Audio API, and WebGL support)

## Troubleshooting

### Camera/Microphone Not Working

1. Check browser permissions in settings
2. Ensure HTTPS is used (localhost exception applies)
3. Verify devices aren't in use by other apps

### Detection Accuracy

- Ensure adequate lighting for face detection
- Position camera at eye level
- Keep background static for gaze tracking
- Use quality microphone for voice detection

### Performance

- Reduce video resolution if CPU-bound
- Adjust detection intervals in `runVideoDetection` and `setupAudioMonitoring`
- Disable unused detection features in config

## License

MIT

## Support

For issues, feature requests, or contributions, visit:
https://github.com/yourplatform/proctor-sdk

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

**Built with** ❤️ for academic integrity
