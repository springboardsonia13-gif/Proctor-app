'use client'

interface PermissionGateProps {
  onRequest: () => void
  error: string | null
  isLoading: boolean
}

export default function PermissionGate({ onRequest, error, isLoading }: PermissionGateProps) {
  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-6">
      <div className="w-full max-w-md text-center">
        <div className="w-20 h-20 rounded-full bg-[#1a1a2e] border border-[#2a2a4a] flex items-center justify-center mx-auto mb-6">
          {isLoading ? (
            <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="12" r="5" stroke="#7c3aed" strokeWidth="1.5" />
              <path d="M8 26c0-4.418 3.582-8 8-8s8 3.582 8 8" stroke="#7c3aed" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="16" cy="16" r="14" stroke="#2a2a4a" strokeWidth="1" />
            </svg>
          )}
        </div>

        <h2 className="text-2xl font-light text-white mb-3">Camera &amp; microphone access</h2>
        <p className="text-[#6b7280] text-sm mb-8 leading-relaxed">
          This assessment requires access to your webcam and microphone to monitor exam integrity.
          Your browser will prompt you to allow access.
        </p>

        {error && (
          <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-4 mb-6 text-left">
            <p className="text-red-400 text-sm font-medium mb-1">Permission denied</p>
            <p className="text-red-500/70 text-xs">{error}</p>
            <p className="text-[#6b7280] text-xs mt-2">
              Please allow camera and microphone access in your browser settings and try again.
            </p>
          </div>
        )}

        <div className="space-y-2 mb-8">
          {[
            { label: 'Webcam', desc: 'Face and gaze monitoring' },
            { label: 'Microphone', desc: 'Voice activity detection' },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-3 bg-[#111120] border border-[#1e1e3a] rounded-lg px-4 py-3">
              <div className="w-2 h-2 rounded-full bg-amber-400" />
              <span className="text-sm text-white">{item.label}</span>
              <span className="text-xs text-[#6b7280] ml-auto">{item.desc}</span>
            </div>
          ))}
        </div>

        <button
          onClick={onRequest}
          disabled={isLoading}
          className="w-full py-3.5 bg-violet-600 hover:bg-violet-500 disabled:bg-violet-900 text-white rounded-xl font-medium text-sm transition-all"
        >
          {isLoading ? 'Requesting access...' : 'Grant access & continue'}
        </button>
      </div>
    </div>
  )
}
