import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Mic, Send, Sparkles, Square, Volume2, VolumeX, X } from 'lucide-react'
import { useCampusStore } from '../../../state/useCampusStore'
import { ApiError } from '../apiClient'
import { mentorService } from '../services/mentorService'
import { speakWithSarvam, stopMentorSpeech } from '../services/mentorSpeech'
import type { MentorChatMessage, MentorOverviewResponse } from '../types/mentor'
import './CampusMentorDialog.css'

const QUICK_ASKS = [
  'What should I work on next?',
  'Where are my weak areas?',
  'Suggest a project for me',
]

interface BrowserSpeechRecognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

function renderInlineMarkdown(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx} className="campus-mentor-bold">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx} className="campus-mentor-code">{part.slice(1, -1)}</code>
    }
    return part
  })
}

function FormattedMentorMessage({ content }: { content: string }) {
  const lines = content.split('\n')
  return (
    <div className="campus-mentor-formatted">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim()
        if (!line) return <div key={idx} className="campus-mentor-spacer" />
        const headingMatch = line.match(/^#{1,4}\s+(.+)$/)
        if (headingMatch?.[1]) {
          return <div key={idx} className="campus-mentor-heading">{renderInlineMarkdown(headingMatch[1])}</div>
        }
        const bulletMatch = line.match(/^[-*]\s+(.+)$/)
        if (bulletMatch?.[1]) {
          return <div key={idx} className="campus-mentor-bullet">• {renderInlineMarkdown(bulletMatch[1])}</div>
        }
        return <div key={idx}>{renderInlineMarkdown(line)}</div>
      })}
    </div>
  )
}

export function CampusMentorDialog({ onClose }: { onClose: () => void }) {
  const [overview, setOverview] = useState<MentorOverviewResponse | null>(null)
  const [messages, setMessages] = useState<MentorChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const speaking = useCampusStore((s) => s.mentorSpeaking)
  const endRef = useRef<HTMLDivElement>(null)
  const voiceEnabledRef = useRef(true)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const speechRecRef = useRef<BrowserSpeechRecognition | null>(null)
  const useBrowserSttRef = useRef(false)

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled
  }, [voiceEnabled])

  const stopSpeech = useCallback(() => {
    stopMentorSpeech()
  }, [])

  const speakText = useCallback(async (rawText: string) => {
    if (!voiceEnabledRef.current) return
    await speakWithSarvam(rawText, { shouldContinue: () => voiceEnabledRef.current })
  }, [])

  const stopMicStream = useCallback(() => {
    if (speechRecRef.current) {
      speechRecRef.current.stop()
      speechRecRef.current = null
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
    recorderRef.current = null
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [])

  useEffect(() => () => {
    stopMicStream()
  }, [stopMicStream])

  useEffect(() => {
    let active = true
    Promise.all([mentorService.getOverview(), mentorService.getChatHistory()])
      .then(([ov, ch]) => {
        if (!active) return
        setOverview(ov)
        setMessages(ch.messages.slice(-12))
        if (ov.greeting) {
          void speakText(`${ov.greeting} ${ov.mentor_summary}`)
        }
      })
      .catch(() => {
        /* Fallback greeting shown when backend unavailable */
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      stopSpeech()
    }
  }, [speakText, stopSpeech])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendText(text: string) {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    setSending(true)
    setInput('')
    try {
      const res = await mentorService.sendChatMessage(trimmed)
      setMessages((prev) => [...prev, res.user_message, res.mentor_message])
      void speakText(res.mentor_message.content)
    } catch {
      setInput(trimmed)
    } finally {
      setSending(false)
    }
  }

  async function toggleVoiceChat() {
    if (recording) {
      if (speechRecRef.current) {
        speechRecRef.current.stop()
        speechRecRef.current = null
      }
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
      setRecording(false)
      return
    }

    if (sending || transcribing) return
    setVoiceError(null)
    stopSpeech()

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition
    }
    const SpeechRecCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition

    if (useBrowserSttRef.current && SpeechRecCtor) {
      const rec = new SpeechRecCtor()
      rec.lang = 'en-IN'
      rec.interimResults = false
      rec.maxAlternatives = 1
      speechRecRef.current = rec
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim()
        if (transcript) void sendText(transcript)
        else setVoiceError('Could not hear speech. Please try again.')
      }
      rec.onerror = (event) => {
        setVoiceError(event.error ? `Mic error: ${event.error}` : 'Voice input failed.')
        setRecording(false)
      }
      rec.onend = () => {
        speechRecRef.current = null
        setRecording(false)
      }
      rec.start()
      setRecording(true)
      return
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceError('Microphone recording is not supported in this browser.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : ''
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      recorderRef.current = recorder

      recorder.ondataavailable = (evt) => {
        if (evt.data.size > 0) chunksRef.current.push(evt.data)
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        chunksRef.current = []
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop())
          streamRef.current = null
        }
        recorderRef.current = null
        if (blob.size < 128) return

        setTranscribing(true)
        void mentorService.transcribe(blob)
          .then((res) => {
            const text = res.transcript?.trim()
            if (text) return sendText(text)
            setVoiceError('Could not hear speech. Please try again.')
          })
          .catch((err) => {
            const isNotFound = err instanceof ApiError && err.status === 404
            const msg = err instanceof Error ? err.message : 'Voice transcription unavailable.'
            if (isNotFound && SpeechRecCtor) {
              useBrowserSttRef.current = true
              setVoiceError('Restart labs-api for Sarvam STT, or tap mic again for browser voice.')
            } else if (isNotFound) {
              setVoiceError('Restart labs-api (port 4000) to enable Sarvam voice transcription.')
            } else {
              setVoiceError(msg)
            }
          })
          .finally(() => setTranscribing(false))
      }

      recorder.start()
      setRecording(true)
    } catch {
      setVoiceError('Microphone permission denied or unavailable.')
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void sendText(input)
  }

  function toggleVoice() {
    setVoiceEnabled((prev) => {
      const next = !prev
      if (!next) stopSpeech()
      return next
    })
  }

  const snap = overview?.snapshot

  return (
    <div className="campus-mentor-panel">
      <div className="campus-mentor-head">
        <div className="campus-mentor-id">
          <div className="campus-mentor-avatar" data-speaking={speaking} aria-hidden="true">
            <Sparkles size={17} />
          </div>
          <div>
            <h2 id="activity-speaker">
              Astra · AI Mentor {speaking && <span className="campus-mentor-speaking-tag">Speaking…</span>}
            </h2>
            <span>
              {snap
                ? `Lvl ${snap.level} · ${snap.completed_labs}/${snap.total_labs} labs · ${snap.problems_solved} solved`
                : 'Personal Learning Companion'}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="campus-mentor-close"
            onClick={toggleVoice}
            aria-label={voiceEnabled ? 'Mute mentor voice' : 'Unmute mentor voice'}
            title={voiceEnabled ? 'Mute mentor voice' : 'Unmute mentor voice'}
          >
            {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button
            type="button"
            className="campus-mentor-close"
            onClick={() => {
              stopSpeech()
              onClose()
            }}
            aria-label="Close mentor dialogue"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="campus-mentor-summary">
        {loading
          ? 'Syncing your Codyss(e)y progress…'
          : overview?.greeting
            ? `${overview.greeting} ${overview.mentor_summary}`
            : 'Ask me about your progress, weak areas, or what lab or challenge to tackle next.'}
      </div>

      <div className="campus-mentor-chat" role="log" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className="campus-mentor-msg" data-role={m.role}>
            {m.role === 'mentor' ? <FormattedMentorMessage content={m.content} /> : <span>{m.content}</span>}
            {m.role === 'mentor' && (
              <button
                type="button"
                className="campus-mentor-replay"
                onClick={() => void speakText(m.content)}
                aria-label="Speak message"
                title="Speak message"
              >
                <Volume2 size={12} />
              </button>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="campus-mentor-chips">
        {QUICK_ASKS.map((q) => (
          <button
            key={q}
            type="button"
            className="campus-mentor-chip"
            disabled={sending}
            onClick={() => void sendText(q)}
          >
            {q}
          </button>
        ))}
      </div>

      {voiceError && <p className="campus-mentor-voice-error" role="alert">{voiceError}</p>}

      <form className="campus-mentor-form" onSubmit={onSubmit}>
        <input
          type="text"
          className="campus-mentor-input"
          placeholder={
            recording
              ? 'Listening… click stop to send'
              : transcribing
                ? 'Transcribing with Sarvam…'
                : 'Ask Astra about your learning…'
          }
          value={input}
          disabled={sending || recording || transcribing}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="button"
          className="campus-mentor-mic"
          data-recording={recording ? 'true' : 'false'}
          disabled={sending || transcribing}
          onClick={() => void toggleVoiceChat()}
          aria-label={recording ? 'Stop recording and send' : 'Speak to Astra'}
          title={recording ? 'Stop & send voice' : 'Voice chat (Sarvam AI)'}
        >
          {recording ? <Square size={14} /> : <Mic size={15} />}
        </button>
        <button type="submit" className="campus-mentor-send" disabled={sending || transcribing || !input.trim()} aria-label="Send">
          <Send size={15} />
        </button>
      </form>
    </div>
  )
}
