import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, Play, Square, StopCircle, Volume2, VolumeX } from 'lucide-react'
import { useCampusStore } from '../../../state/useCampusStore'
import { reverseClassroomService } from '../services/reverseClassroomService'
import type { LanguageMode, ReverseClassroomCatalog, ReverseClassroomSession } from '../types/reverseClassroom'

function getLastStudentLine(session: ReverseClassroomSession | null): string {
  const history = session?.conversation_history ?? []
  const last = [...history].reverse().find((m) => m.role === 'student')
  return last?.content ?? ''
}

function buildQuickAnswers(session: ReverseClassroomSession | null): readonly { label: string; text: string }[] {
  const topic = session?.topic || 'this concept'
  const turns = session?.session_state.turns_completed ?? 0
  if (turns === 0) {
    return [
      {
        label: 'Explain core idea',
        text: `Let's start with the core idea of ${topic}: what problem it solves and how the main mechanism works.`,
      },
      {
        label: 'Give an example',
        text: `Here is a simple real-world example of ${topic} in action so you can see how the pieces fit together.`,
      },
      {
        label: 'Check understanding',
        text: `Before we go deeper into ${topic}, how would you explain the main rule in your own words?`,
      },
    ]
  }
  return [
    {
      label: 'Clarify step by step',
      text: `Let's trace ${topic} step by step: identify the inputs, follow the control flow, and check the edge cases.`,
    },
    {
      label: 'Contrast common bug',
      text: `A common mistake in ${topic} is skipping boundary or error handling—here is how to avoid it.`,
    },
    {
      label: 'Prompt Sora to solve',
      text: `Good question! Using that rule on ${topic}, how would you fix or structure it now?`,
    },
  ]
}

export function ReverseClassroomInWorldBar({ onOpenFullStudio }: { onOpenFullStudio: () => void }) {
  const [catalog, setCatalog] = useState<ReverseClassroomCatalog | null>(null)
  const [session, setSession] = useState<ReverseClassroomSession | null>(null)
  const [selectedSubject, setSelectedSubject] = useState('')
  const [selectedTopic, setSelectedTopic] = useState('')
  const [loading, setLoading] = useState(true)
  const [classStarted, setClassStarted] = useState(false)
  const [sending, setSending] = useState(false)
  const [recording, setRecording] = useState(false)
  const [ending, setEnding] = useState(false)
  const [updatingLang, setUpdatingLang] = useState(false)
  const [customInput, setCustomInput] = useState('')
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const speakLine = useCallback(async (active: ReverseClassroomSession, text: string) => {
    if (!text) return
    useCampusStore.getState().setSoraSpeech(text, !muted)
    if (muted) return

    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    try {
      const url = await reverseClassroomService.fetchTtsAudioUrl(active.id, text)
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => {
        URL.revokeObjectURL(url)
        useCampusStore.getState().setSoraSpeech(text, false)
      }
      audio.onerror = () => {
        URL.revokeObjectURL(url)
        useCampusStore.getState().setSoraSpeech(text, false)
      }
      await audio.play()
    } catch {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.onend = () => useCampusStore.getState().setSoraSpeech(text, false)
        utterance.onerror = () => useCampusStore.getState().setSoraSpeech(text, false)
        window.speechSynthesis.speak(utterance)
      } else {
        useCampusStore.getState().setSoraSpeech(text, false)
      }
    }
  }, [muted])

  useEffect(() => {
    let cancelled = false
    async function init() {
      setLoading(true)
      setError(null)
      try {
        const [{ items }, catalogData] = await Promise.all([
          reverseClassroomService.listSessions(10),
          reverseClassroomService.getCatalog(),
        ])
        const existing = items.find((s) => s.status === 'active')
        let loaded: ReverseClassroomSession
        if (existing) {
          loaded = await reverseClassroomService.getSession(existing.id)
        } else {
          const firstSubject = catalogData.subjects[0]
          const subjectId = firstSubject?.id ?? 'dsa'
          const topicName = firstSubject?.topics[0] ?? 'Arrays & Indexing'
          loaded = await reverseClassroomService.createSession({
            subject: subjectId,
            topic: topicName,
            difficulty: 'beginner',
            language: 'en',
            interaction_mode: 'text',
          })
        }
        if (cancelled) return
        setCatalog(catalogData)
        setSession(loaded)
        setSelectedSubject(loaded.subject)
        setSelectedTopic(loaded.topic)
        const line = getLastStudentLine(loaded)
        if (line) useCampusStore.getState().setSoraSpeech(line, false, false)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to connect to Reverse Classroom API.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void init()
    return () => {
      cancelled = true
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
      recorderRef.current = null
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  async function handleLanguageChange(nextLang: LanguageMode) {
    if (!session || updatingLang || nextLang === session.language) return
    setUpdatingLang(true)
    setError(null)
    try {
      const updated = await reverseClassroomService.updateLanguage(session.id, nextLang)
      setSession(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update language.')
    } finally {
      setUpdatingLang(false)
    }
  }

  async function startTopicSession(subjectId: string, topicName: string) {
    if (!subjectId || !topicName || sending || loading) return
    setLoading(true)
    setError(null)
    try {
      const created = await reverseClassroomService.createSession({
        subject: subjectId,
        topic: topicName,
        difficulty: session?.difficulty ?? 'beginner',
        language: session?.language ?? 'en',
        interaction_mode: 'text',
      })
      setSession(created)
      setSelectedSubject(created.subject)
      setSelectedTopic(created.topic)
      setClassStarted(true)
      const line = getLastStudentLine(created)
      useCampusStore.getState().setReverseClassActive(true, 0)
      if (line) {
        useCampusStore.getState().setSoraSpeech(line, false, true)
        void speakLine(created, line)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start topic session.')
    } finally {
      setLoading(false)
    }
  }

  function handleStartClass() {
    if (loading || sending) return
    if (
      session &&
      session.status === 'active' &&
      session.subject === selectedSubject &&
      session.topic === selectedTopic
    ) {
      setClassStarted(true)
      const line = getLastStudentLine(session)
      useCampusStore.getState().setReverseClassActive(true, 0)
      if (line) {
        useCampusStore.getState().setSoraSpeech(line, false, true)
        void speakLine(session, line)
      }
      return
    }
    void startTopicSession(selectedSubject, selectedTopic)
  }

  async function submitAnswer(text: string) {
    const trimmed = text.trim()
    if (!trimmed || !session || sending) return
    setSending(true)
    setError(null)
    try {
      const res = await reverseClassroomService.sendMessage(session.id, trimmed, session.language)
      setSession(res.session)
      setCustomInput('')
      useCampusStore.getState().setReverseClassActive(true)
      useCampusStore.getState().advanceReverseStudent()
      await speakLine(res.session, res.student_message.content)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send answer to Sora.')
    } finally {
      setSending(false)
    }
  }

  async function toggleVoiceTurn() {
    if (recording) {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
      setRecording(false)
      return
    }

    if (!session || sending || ending) return
    setError(null)
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is not supported in this browser.')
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

        setSending(true)
        void reverseClassroomService.sendVoiceTurn(session.id, blob, session.language)
          .then(async (res) => {
            setSession(res.session)
            useCampusStore.getState().setReverseClassActive(true)
            useCampusStore.getState().advanceReverseStudent()
            const replyText = res.student_message.content
            if (!muted && res.audio_base64 && res.audio_mime_type) {
              useCampusStore.getState().setSoraSpeech(replyText, true)
              const audio = new Audio(`data:${res.audio_mime_type};base64,${res.audio_base64}`)
              audioRef.current = audio
              audio.onended = () => useCampusStore.getState().setSoraSpeech(replyText, false)
              audio.onerror = () => useCampusStore.getState().setSoraSpeech(replyText, false)
              await audio.play().catch(() => useCampusStore.getState().setSoraSpeech(replyText, false))
            } else {
              await speakLine(res.session, replyText)
            }
          })
          .catch((err) => {
            setError(err instanceof Error ? err.message : 'Voice turn failed. Try speaking again or type.')
          })
          .finally(() => setSending(false))
      }

      recorder.start()
      setRecording(true)
    } catch {
      setError('Microphone permission denied or unavailable.')
    }
  }

  async function handleEndClass() {
    if (!session || ending || session.status !== 'active') return
    setEnding(true)
    setError(null)
    try {
      const completed = await reverseClassroomService.endSession(session.id)
      setSession(completed)
      useCampusStore.getState().setReverseClassActive(false)
      const feedback = completed.final_evaluation?.ai_student_feedback
      if (feedback) {
        await speakLine(completed, feedback)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to end class and generate report.')
    } finally {
      setEnding(false)
    }
  }

  const quickAnswers = buildQuickAnswers(session)
  const currentLine = getLastStudentLine(session)
  const evalData = session?.final_evaluation

  return (
    <div
      style={{
        position: 'fixed',
        right: '0.8rem',
        top: '3.6rem',
        maxHeight: 'calc(100dvh - 4.5rem)',
        overflowY: 'auto',
        zIndex: 25,
        width: 'min(420px, calc(100vw - 1.6rem))',
        background: 'rgba(17, 27, 29, 0.92)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(179, 152, 216, 0.45)',
        borderRadius: '12px',
        padding: '0.75rem 0.9rem',
        color: '#f2efe9',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.55rem',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#b398d8', letterSpacing: '0.03em' }}>
          {session ? `SORA · ${session.topic.toUpperCase()}` : 'SORA · AI STUDENT'}
        </span>
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          {session && (
            <select
              aria-label="Sora response language"
              value={session.language}
              disabled={updatingLang || sending}
              onChange={(e) => void handleLanguageChange(e.currentTarget.value as LanguageMode)}
              style={{
                padding: '0.22rem 0.35rem',
                fontSize: '0.75rem',
                borderRadius: '6px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(12, 18, 20, 0.85)',
                color: '#f2efe9',
              }}
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="auto">Auto</option>
            </select>
          )}
          {session && currentLine && (
            <button
              type="button"
              onClick={() => void speakLine(session, currentLine)}
              title="Hear Sora"
              style={{ padding: '0.25rem 0.45rem', fontSize: '0.75rem' }}
            >
              Hear Sora
            </button>
          )}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute Sora' : 'Mute Sora'}
            style={{ padding: '0.25rem 0.4rem' }}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          {classStarted && session && session.status === 'active' && (
            <button
              type="button"
              disabled={ending || sending}
              onClick={() => void handleEndClass()}
              style={{
                padding: '0.25rem 0.5rem',
                fontSize: '0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                background: 'rgba(183, 68, 56, 0.85)',
                border: '1px solid rgba(252, 165, 165, 0.45)',
                color: '#fff',
                borderRadius: '6px',
              }}
            >
              <StopCircle size={13} />
              {ending ? 'Evaluating…' : 'End Class'}
            </button>
          )}
          <button type="button" onClick={onOpenFullStudio} style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
            Full Studio
          </button>
        </div>
      </div>

      {loading && <p style={{ margin: 0, fontSize: '0.82rem', color: '#c4d0d2' }}>Connecting to Sora...</p>}
      {error && <p role="alert" style={{ margin: 0, fontSize: '0.8rem', color: '#f2a29b' }}>{error}</p>}

      {catalog && catalog.subjects.length > 0 && (
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          <select
            aria-label="Subject"
            value={selectedSubject}
            disabled={loading || sending}
            onChange={(e) => {
              const nextSubjId = e.currentTarget.value
              setSelectedSubject(nextSubjId)
              const subj = catalog.subjects.find((s) => s.id === nextSubjId)
              const firstTopic = subj?.topics[0] ?? ''
              setSelectedTopic(firstTopic)
            }}
            style={{
              flex: 1,
              minWidth: 0,
              padding: '0.24rem 0.4rem',
              fontSize: '0.76rem',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(12, 18, 20, 0.85)',
              color: '#f2efe9',
            }}
          >
            {catalog.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select
            aria-label="Topic"
            value={selectedTopic}
            disabled={loading || sending}
            onChange={(e) => setSelectedTopic(e.currentTarget.value)}
            style={{
              flex: 1.3,
              minWidth: 0,
              padding: '0.24rem 0.4rem',
              fontSize: '0.76rem',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(12, 18, 20, 0.85)',
              color: '#f2efe9',
            }}
          >
            {(catalog.subjects.find((s) => s.id === selectedSubject)?.topics ?? []).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          {!classStarted ? (
            <button
              type="button"
              disabled={loading || sending || !selectedTopic}
              onClick={handleStartClass}
              style={{
                padding: '0.26rem 0.65rem',
                fontSize: '0.76rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                background: '#29473e',
                border: '1px solid #dfb761',
                color: '#f4e9d5',
                borderRadius: '6px',
              }}
            >
              <Play size={12} />
              Start Class
            </button>
          ) : (
            <button
              type="button"
              disabled={loading || sending || !selectedTopic || (session?.subject === selectedSubject && session?.topic === selectedTopic)}
              onClick={() => void startTopicSession(selectedSubject, selectedTopic)}
              style={{ padding: '0.24rem 0.5rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
            >
              Teach Topic
            </button>
          )}
        </div>
      )}

      {!loading && !classStarted && session?.status === 'active' && (
        <p style={{ margin: 0, fontSize: '0.78rem', color: '#c4d0d2' }}>
          Pick a subject &amp; topic, then click <strong>Start Class</strong> to begin teaching Sora and classmates.
        </p>
      )}

      {!loading && session && evalData && session.status !== 'active' && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.55rem',
            padding: '0.65rem 0.75rem',
            borderRadius: '10px',
            background: 'rgba(30, 42, 46, 0.85)',
            border: '1px solid rgba(223, 183, 97, 0.4)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <strong style={{ color: '#dfb761', fontSize: '0.84rem' }}>Teaching Report</strong>
            <span
              style={{
                padding: '0.18rem 0.5rem',
                borderRadius: '999px',
                background: 'rgba(223, 183, 97, 0.18)',
                border: '1px solid rgba(223, 183, 97, 0.5)',
                color: '#f8e7b8',
                fontWeight: 700,
                fontSize: '0.8rem',
              }}
            >
              {Math.round(evalData.overall_score)} / 100
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.4, color: '#e2e8f0', fontStyle: 'italic' }}>
            &ldquo;{evalData.ai_student_feedback}&rdquo; — Sora
          </p>

          {evalData.dimensions.length > 0 && (
            <div style={{ display: 'grid', gap: '0.3rem' }}>
              {evalData.dimensions.map((dim) => (
                <div key={dim.name} style={{ fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1' }}>
                    <span>{dim.name}</span>
                    <strong>{Math.round(dim.score)}/100</strong>
                  </div>
                  <div style={{ height: '5px', borderRadius: '999px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden', marginTop: '2px' }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(0, dim.score))}%`,
                        height: '100%',
                        background: '#b398d8',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {evalData.what_you_taught_well.length > 0 && (
            <div style={{ fontSize: '0.76rem', color: '#a7f3d0' }}>
              <strong>Taught well:</strong> {evalData.what_you_taught_well[0]?.concept} — {evalData.what_you_taught_well[0]?.evidence}
            </div>
          )}

          {evalData.where_you_struggled.length > 0 && (
            <div style={{ fontSize: '0.76rem', color: '#fde68a' }}>
              <strong>Improve next:</strong> {evalData.where_you_struggled[0]?.issue} — {evalData.where_you_struggled[0]?.evidence}
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.2rem' }}>
            <button
              type="button"
              onClick={() => void startTopicSession(selectedSubject, selectedTopic)}
              style={{ flex: 1, padding: '0.32rem 0.55rem', fontSize: '0.78rem' }}
            >
              Start New Class
            </button>
            <button
              type="button"
              onClick={onOpenFullStudio}
              style={{ padding: '0.32rem 0.55rem', fontSize: '0.78rem' }}
            >
              Full Report
            </button>
          </div>
        </div>
      )}

      {!loading && classStarted && session && session.status === 'active' && (
        <>
          {currentLine && (
            <div
              style={{
                padding: '0.45rem 0.65rem',
                borderRadius: '8px',
                background: 'rgba(179, 152, 216, 0.12)',
                borderLeft: '3px solid #b398d8',
                fontSize: '0.82rem',
                lineHeight: 1.4,
                color: '#f6f2fa',
              }}
            >
              <strong style={{ color: '#cbb6ea', fontSize: '0.72rem', display: 'block', marginBottom: '0.15rem' }}>
                Sora asks:
              </strong>
              {currentLine}
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {quickAnswers.map((ans) => (
              <button
                key={ans.label}
                type="button"
                disabled={sending}
                onClick={() => void submitAnswer(ans.text)}
                style={{
                  fontSize: '0.78rem',
                  padding: '0.35rem 0.6rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(179, 152, 216, 0.5)',
                  background: 'rgba(87, 74, 110, 0.45)',
                  color: '#f6f2fa',
                  cursor: sending ? 'wait' : 'pointer',
                }}
              >
                {sending ? 'Sending…' : ans.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void submitAnswer(customInput)
            }}
            style={{ display: 'flex', gap: '0.4rem' }}
          >
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.currentTarget.value)}
              placeholder={recording ? 'Listening… tap stop to send' : "Answer Sora's question..."}
              disabled={sending || recording}
              style={{
                flex: 1,
                minWidth: 0,
                padding: '0.38rem 0.55rem',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(12, 18, 20, 0.8)',
                color: '#f2efe9',
                fontSize: '0.82rem',
              }}
            />
            <button
              type="button"
              disabled={sending || ending}
              onClick={() => void toggleVoiceTurn()}
              aria-label={recording ? 'Stop recording and send' : 'Speak to Sora'}
              title={recording ? 'Stop & send voice' : 'Voice conversation (Sarvam AI)'}
              style={{
                padding: '0.38rem 0.6rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '8px',
                border: recording ? '1px solid #fca5a5' : '1px solid rgba(179, 152, 216, 0.55)',
                background: recording ? '#b74438' : 'rgba(87, 74, 110, 0.55)',
                color: '#ffffff',
              }}
            >
              {recording ? <Square size={14} /> : <Mic size={15} />}
            </button>
            <button type="submit" disabled={sending || recording || !customInput.trim()} style={{ padding: '0.38rem 0.7rem', fontSize: '0.8rem' }}>
              Send
            </button>
          </form>
        </>
      )}
    </div>
  )
}
