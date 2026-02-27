'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FiMic, FiMicOff, FiPhoneOff, FiVideo, FiVideoOff } from 'react-icons/fi'
import { HiOutlineStatusOnline } from 'react-icons/hi'

const VOICE_AGENT_ID = '69a19d9a649b140a1ca2b638'

interface TranscriptEntry {
  role: string
  text: string
}

interface InterviewRoomProps {
  onEnd: (transcript: TranscriptEntry[]) => void
  candidateName?: string
}

export default function InterviewRoom({ onEnd, candidateName }: InterviewRoomProps) {
  const [isConnecting, setIsConnecting] = useState(true)
  const [isConnected, setIsConnected] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isCameraOn, setIsCameraOn] = useState(true)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [currentCaption, setCurrentCaption] = useState('')
  const [timeLeft, setTimeLeft] = useState(30 * 60)
  const [error, setError] = useState('')
  const [aiSpeaking, setAiSpeaking] = useState(false)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const playbackContextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const nextPlayTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const transcriptRef = useRef<TranscriptEntry[]>([])
  const sampleRateRef = useRef(24000)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const captionScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    transcriptRef.current = transcript
  }, [transcript])

  useEffect(() => {
    if (captionScrollRef.current) {
      captionScrollRef.current.scrollTop = captionScrollRef.current.scrollHeight
    }
  }, [transcript, currentCaption])

  const startSession = useCallback(async () => {
    try {
      setIsConnecting(true)
      setError('')

      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!res.ok) {
        throw new Error(`Failed to start session: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate ?? 24000
      sampleRateRef.current = sampleRate

      if (!wsUrl) {
        throw new Error('No WebSocket URL returned from server')
      }

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = async () => {
        setIsConnected(true)
        setIsConnecting(false)

        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
          streamRef.current = stream

          if (videoRef.current) {
            videoRef.current.srcObject = stream
          }

          const audioContext = new AudioContext({ sampleRate })
          audioContextRef.current = audioContext

          const source = audioContext.createMediaStreamSource(stream)
          sourceRef.current = source

          const processor = audioContext.createScriptProcessor(4096, 1, 1)
          processorRef.current = processor

          const silentGain = audioContext.createGain()
          silentGain.gain.value = 0
          silentGain.connect(audioContext.destination)
          source.connect(processor)
          processor.connect(silentGain)

          processor.onaudioprocess = (e) => {
            if (isMutedRef.current) return
            if (ws.readyState !== WebSocket.OPEN) return

            const float32 = e.inputBuffer.getChannelData(0)
            const pcm16 = new Int16Array(float32.length)
            for (let i = 0; i < float32.length; i++) {
              pcm16[i] = Math.max(-32768, Math.min(32767, Math.round(float32[i] * 32767)))
            }
            const uint8 = new Uint8Array(pcm16.buffer)
            let binary = ''
            for (let i = 0; i < uint8.length; i++) {
              binary += String.fromCharCode(uint8[i])
            }
            const base64 = btoa(binary)
            ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
          }

          const playbackCtx = new AudioContext({ sampleRate })
          playbackContextRef.current = playbackCtx
          nextPlayTimeRef.current = 0

        } catch (mediaErr) {
          setError('Could not access microphone/camera. Please check permissions.')
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio) {
            setAiSpeaking(true)
            const binary = atob(msg.audio)
            const bytes = new Uint8Array(binary.length)
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i)
            }
            const pcm16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(pcm16.length)
            for (let i = 0; i < pcm16.length; i++) {
              float32[i] = pcm16[i] / 32768
            }

            const playCtx = playbackContextRef.current
            if (playCtx) {
              const buffer = playCtx.createBuffer(1, float32.length, sampleRateRef.current)
              buffer.getChannelData(0).set(float32)
              const sourceNode = playCtx.createBufferSource()
              sourceNode.buffer = buffer
              sourceNode.connect(playCtx.destination)

              const now = playCtx.currentTime
              if (nextPlayTimeRef.current < now) {
                nextPlayTimeRef.current = now
              }
              sourceNode.start(nextPlayTimeRef.current)
              nextPlayTimeRef.current += buffer.duration

              sourceNode.onended = () => {
                if (playCtx.currentTime >= nextPlayTimeRef.current - 0.05) {
                  setAiSpeaking(false)
                }
              }
            }
          } else if (msg.type === 'transcript') {
            const role = msg.role || 'assistant'
            const text = msg.text || ''
            if (text.trim()) {
              setTranscript(prev => [...prev, { role, text }])
              setCurrentCaption(text)
            }
          } else if (msg.type === 'thinking') {
            setCurrentCaption('Thinking...')
          } else if (msg.type === 'clear') {
            setCurrentCaption('')
          } else if (msg.type === 'error') {
            setError(msg.message || 'Voice agent error')
          }
        } catch {
          // ignore parse errors
        }
      }

      ws.onerror = () => {
        setError('WebSocket connection error')
        setIsConnecting(false)
      }

      ws.onclose = () => {
        setIsConnected(false)
        setIsConnecting(false)
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start voice session')
      setIsConnecting(false)
    }
  }, [])

  useEffect(() => {
    startSession()

    return () => {
      cleanup()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (isConnected) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleEndCall()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected])

  const cleanup = () => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    if (playbackContextRef.current) {
      playbackContextRef.current.close()
      playbackContextRef.current = null
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    nextPlayTimeRef.current = 0
  }

  const handleEndCall = () => {
    cleanup()
    onEnd(transcriptRef.current)
  }

  const toggleMute = () => {
    setIsMuted(prev => !prev)
  }

  const toggleCamera = () => {
    setIsCameraOn(prev => {
      const newVal = !prev
      if (streamRef.current) {
        streamRef.current.getVideoTracks().forEach(t => {
          t.enabled = newVal
        })
      }
      return newVal
    })
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0f1219] flex flex-col text-white">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-semibold text-sm">
            AI
          </div>
          <div>
            <p className="text-sm font-medium text-white/90">InterviewAI Session</p>
            <div className="flex items-center gap-2 text-xs text-white/50">
              {isConnected && <HiOutlineStatusOnline className="text-green-400 w-3 h-3" />}
              <span>{isConnected ? 'Connected' : isConnecting ? 'Connecting...' : 'Disconnected'}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="border-white/20 text-white bg-white/5 font-mono text-sm px-3 py-1">
            {formatTime(timeLeft)}
          </Badge>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center relative">
        {/* AI Avatar area */}
        <div className="flex flex-col items-center gap-6">
          <div className={`w-40 h-40 rounded-full flex items-center justify-center relative ${aiSpeaking ? '' : ''}`}>
            {/* Animated rings */}
            <div className={`absolute inset-0 rounded-full border-2 border-blue-500/30 ${aiSpeaking ? 'animate-ping' : ''}`} style={{ animationDuration: '2s' }} />
            <div className={`absolute inset-2 rounded-full border border-blue-400/20 ${aiSpeaking ? 'animate-pulse' : ''}`} />
            <div className={`absolute inset-4 rounded-full border border-indigo-400/20 ${aiSpeaking ? 'animate-pulse' : ''}`} style={{ animationDelay: '0.5s' }} />
            <div className="w-28 h-28 rounded-full bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-2xl shadow-blue-500/20">
              <svg className="w-14 h-14 text-white/90" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
              </svg>
            </div>
          </div>
          <div className="text-center">
            <p className="text-lg font-medium text-white/90">AI Interviewer</p>
            <p className="text-sm text-white/40">{aiSpeaking ? 'Speaking...' : isConnected ? 'Listening...' : 'Connecting...'}</p>
          </div>
        </div>

        {/* Candidate camera PIP */}
        <div className="absolute bottom-6 right-6 w-48 h-36 rounded-2xl overflow-hidden border-2 border-white/10 bg-black/50 shadow-2xl">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`w-full h-full object-cover ${isCameraOn ? '' : 'hidden'}`}
          />
          {!isCameraOn && (
            <div className="w-full h-full flex items-center justify-center bg-gray-800">
              <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center text-white font-semibold text-lg">
                {candidateName ? candidateName.charAt(0).toUpperCase() : 'Y'}
              </div>
            </div>
          )}
          <div className="absolute bottom-2 left-2">
            <Badge variant="outline" className="border-white/20 text-white/80 bg-black/40 text-[10px] px-2">
              You
            </Badge>
          </div>
        </div>
      </div>

      {/* Transcript/Caption area */}
      <div ref={captionScrollRef} className="px-6 pb-2 max-h-32 overflow-y-auto">
        {transcript.length > 0 && (
          <div className="max-w-2xl mx-auto space-y-2">
            {transcript.slice(-4).map((entry, idx) => (
              <div key={idx} className={`flex gap-2 text-sm ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <span className={`px-3 py-1.5 rounded-xl max-w-md ${entry.role === 'user' ? 'bg-blue-600/30 text-blue-100' : 'bg-white/10 text-white/80'}`}>
                  {entry.text}
                </span>
              </div>
            ))}
          </div>
        )}
        {currentCaption && transcript.length === 0 && (
          <div className="max-w-2xl mx-auto text-center">
            <p className="text-sm text-white/60 bg-white/5 inline-block px-4 py-2 rounded-xl">{currentCaption}</p>
          </div>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="px-6 pb-2">
          <div className="max-w-md mx-auto bg-red-500/20 border border-red-500/30 text-red-200 text-sm px-4 py-2 rounded-xl text-center">
            {error}
          </div>
        </div>
      )}

      {/* Bottom controls */}
      <div className="flex items-center justify-center gap-4 py-6">
        <Button
          variant="outline"
          size="icon"
          className={`w-14 h-14 rounded-full border-white/20 ${isMuted ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-white/10 text-white hover:bg-white/20'}`}
          onClick={toggleMute}
        >
          {isMuted ? <FiMicOff className="w-5 h-5" /> : <FiMic className="w-5 h-5" />}
        </Button>

        <Button
          variant="outline"
          size="icon"
          className={`w-14 h-14 rounded-full border-white/20 ${!isCameraOn ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-white/10 text-white hover:bg-white/20'}`}
          onClick={toggleCamera}
        >
          {isCameraOn ? <FiVideo className="w-5 h-5" /> : <FiVideoOff className="w-5 h-5" />}
        </Button>

        <Button
          className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/30"
          onClick={handleEndCall}
        >
          <FiPhoneOff className="w-6 h-6" />
        </Button>
      </div>

      {/* Connecting overlay */}
      {isConnecting && (
        <div className="absolute inset-0 bg-[#0f1219]/90 flex items-center justify-center z-10">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full border-4 border-blue-500/30 border-t-blue-500 animate-spin mx-auto" />
            <p className="text-white/70 text-sm">Connecting to AI Interviewer...</p>
            <p className="text-white/40 text-xs">Setting up voice session</p>
          </div>
        </div>
      )}
    </div>
  )
}
