'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { VoxelMascot3D, type MascotPhase } from '@/components/ui/voxel-mascot-3d'

interface ChatMsg {
  sender: 'bot' | 'student'
  text: string
}

export function FloatingVoxelChatbot({ studentName = 'Explorer' }: { studentName?: string }) {
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<MascotPhase>('idle')
  const [input, setInput] = useState('')
  const id = useId()
  const launcher = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const thinking = phase === 'thinking'
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      sender: 'bot',
      text: `Hey ${studentName}! I'm QuestBot 3D. Drag me to spin me around, or ask me about the 3D Virtual Campus, AI Classroom, and Code Battles!`,
    },
  ])

  useEffect(() => {
    return () => {
      if (replyTimer.current !== null) clearTimeout(replyTimer.current)
    }
  }, [])

  useEffect(() => {
    if (open) closeButton.current?.focus()
  }, [open])

  useEffect(() => {
    if (phase !== 'reply') return
    const settle = setTimeout(() => setPhase('idle'), 600)
    return () => clearTimeout(settle)
  }, [phase])

  useEffect(() => {
    const element = transcript.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages, open])

  function close() {
    setOpen(false)
    launcher.current?.focus()
  }

  function getBotReply(query: string): string {
    const q = query.toLowerCase()
    if (q.includes('campus') || q.includes('3d') || q.includes('avatar')) {
      return 'In the 3D Virtual Campus, you can pick Pip or Patch as your voxel avatar, walk across bridges, and talk to Hikari or Astra AI Mentor!'
    }
    if (q.includes('classroom') || q.includes('reverse') || q.includes('teach')) {
      return 'In Reverse Classroom, an AI student writes buggy code and asks you to explain the bug and teach the fix — one of the fastest ways to master DSA and debugging.'
    }
    if (q.includes('battle') || q.includes('arena') || q.includes('xp')) {
      return 'Compete in live coding duels and debugging challenges in the Competition Arcade to earn XP, climb the leaderboard, and unlock milestones!'
    }
    return 'Great question! Click "Enter Campus" in the navbar to explore the 3D world, or open the Student Dashboard to track your XP and streaks.'
  }

  function sendPrompt(text: string) {
    const trimmed = text.trim()
    if (!trimmed || replyTimer.current !== null) return
    setMessages((prev) => [...prev, { sender: 'student', text: trimmed }])
    setInput('')
    setPhase('thinking')

    replyTimer.current = setTimeout(() => {
      replyTimer.current = null
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: getBotReply(trimmed) },
      ])
      setPhase('reply')
    }, 550)
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    sendPrompt(input)
  }

  return (
    <div className="fixed [right:max(1rem,env(safe-area-inset-right))] [bottom:max(1rem,env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          id={id}
          aria-labelledby={`${id}-title`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close()
          }}
          className="w-[min(370px,calc(100vw_-_2rem))] overflow-hidden rounded-3xl border-2 border-[#111] bg-[#fffaf4] shadow-[0_24px_60px_rgba(23,45,74,0.22)]"
        >
          {/* Header with Interactive 3D Mascot */}
          <div className="flex items-center justify-between border-b-2 border-[#111]/15 bg-gradient-to-r from-[#fff7ed] via-[#ffedd5] to-[#fef3c7] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <VoxelMascot3D scale={0.68} phase={phase} />
              <div>
                <h2
                  id={`${id}-title`}
                  className="text-sm font-extrabold text-[#172d4a]"
                >
                  QuestBot 3D
                </h2>
                <p
                  role="status"
                  className="text-[11px] font-medium text-[#9a3412]"
                >
                  {thinking ? 'Thinking…' : 'Drag or tap QuestBot to turn it'}
                </p>
              </div>
            </div>
            <button
              type="button"
              ref={closeButton}
              onClick={close}
              aria-label="Close 3D chatbot"
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-[#111]/15 bg-white/80 text-xs font-bold text-[#684d30] hover:bg-white"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div
            ref={transcript}
            role="log"
            aria-label="QuestBot conversation"
            className="max-h-[min(16rem,40dvh)] space-y-2.5 overflow-y-auto p-4"
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.sender === 'student' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    msg.sender === 'student'
                      ? 'bg-[#111827] text-white'
                      : 'border border-[#111]/10 bg-white text-[#172d4a] shadow-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Chips */}
          <div className="flex flex-wrap gap-1.5 px-4 pb-2">
            {['3D Virtual Campus', 'Reverse Classroom', 'Code Battle & XP'].map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={thinking}
                  onClick={() => sendPrompt(chip)}
                  className="cursor-pointer rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[10px] font-semibold text-[#9a3412] hover:bg-orange-100 disabled:opacity-60"
                >
                  {chip}
                </button>
              )
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex gap-2 border-t border-[#111]/10 bg-white/80 p-3"
          >
            <input
              type="text"
              name="questbot-question"
              aria-label="Question for QuestBot"
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask QuestBot 3D…"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#172d4a] placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={thinking || !input.trim()}
              className="cursor-pointer rounded-xl bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-800 disabled:opacity-60"
            >
              Ask
            </button>
          </form>
        </section>
      )}

      {/* Floating 3D Mascot Launcher */}
      <button
        type="button"
        ref={launcher}
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={open ? 'Minimize QuestBot 3D' : 'Open QuestBot 3D'}
        style={{ background: 'transparent', border: 'none', padding: 0, minHeight: 0, boxShadow: 'none' }}
        className="cursor-pointer rounded-xl border-0 bg-transparent p-0"
      >
        <VoxelMascot3D scale={0.74} phase={phase} interactive={false} />
      </button>
    </div>
  )
}
