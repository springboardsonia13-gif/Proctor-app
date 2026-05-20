'use client'

interface LoadingScreenProps {
  message: string
  submessage?: string
}

export default function LoadingScreen({ message, submessage }: LoadingScreenProps) {
  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
      <div className="text-center">
        <div className="relative w-16 h-16 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full border border-violet-900/50" />
          <div className="absolute inset-0 rounded-full border-t border-violet-500 animate-spin" />
          <div className="absolute inset-2 rounded-full border border-violet-900/30" />
          <div className="absolute inset-2 rounded-full border-t border-violet-400/60 animate-spin" style={{ animationDelay: '-0.3s' }} />
        </div>
        <p className="text-white font-medium text-sm mb-1">{message}</p>
        {submessage && (
          <p className="text-[#4b5563] text-xs">{submessage}</p>
        )}
      </div>
    </div>
  )
}
