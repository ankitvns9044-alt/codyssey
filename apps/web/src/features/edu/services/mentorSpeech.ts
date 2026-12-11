import { useCampusStore } from '../../../state/useCampusStore'
import { mentorService } from './mentorService'

let activeAudio: HTMLAudioElement | null = null
let activeAudioUrl: string | null = null
let activeRequestId = 0
let pendingUnlockCleanup: (() => void) | null = null
const ttsCache = new Map<string, Blob>()

function clearPendingUnlock(): void {
  if (pendingUnlockCleanup) {
    pendingUnlockCleanup()
    pendingUnlockCleanup = null
  }
}

export function stopMentorSpeech(): void {
  activeRequestId += 1
  clearPendingUnlock()
  if (activeAudio) {
    activeAudio.pause()
    activeAudio.src = ''
    activeAudio = null
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl)
    activeAudioUrl = null
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
  useCampusStore.setState({ mentorSpeaking: false })
}

async function playSarvamBlob(
  blob: Blob,
  requestId: number,
  shouldContinue?: () => boolean,
): Promise<'played' | 'blocked' | 'cancelled'> {
  if (requestId !== activeRequestId || (shouldContinue && !shouldContinue())) {
    return 'cancelled'
  }

  const url = URL.createObjectURL(blob)
  activeAudioUrl = url
  const audio = new Audio(url)
  activeAudio = audio
  audio.onended = () => {
    if (requestId === activeRequestId) stopMentorSpeech()
  }
  audio.onerror = () => {
    if (requestId === activeRequestId) stopMentorSpeech()
  }

  try {
    await audio.play()
    return 'played'
  } catch (err) {
    if (requestId !== activeRequestId) return 'cancelled'
    if (err instanceof DOMException && err.name === 'NotAllowedError') {
      // Autoplay blocked before user gesture: clean up current audio element without falling back to OS TTS
      if (activeAudio === audio) {
        activeAudio = null
      }
      if (activeAudioUrl === url) {
        URL.revokeObjectURL(url)
        activeAudioUrl = null
      }
      useCampusStore.setState({ mentorSpeaking: false })
      return 'blocked'
    }
    throw err
  }
}

export async function speakWithSarvam(
  rawText: string,
  options?: { shouldContinue?: () => boolean; allowFallback?: boolean },
): Promise<void> {
  const clean = rawText.replace(/\*\*/g, '').replace(/`/g, '').trim()
  if (!clean) return
  if (options?.shouldContinue && !options.shouldContinue()) return

  stopMentorSpeech()
  const requestId = activeRequestId
  const cacheKey = clean.slice(0, 1200)
  useCampusStore.setState({ mentorSpeaking: true })

  let blob: Blob | undefined = ttsCache.get(cacheKey)
  if (!blob) {
    try {
      blob = await mentorService.speak(cacheKey)
      if (ttsCache.size >= 16) {
        const oldest = ttsCache.keys().next().value
        if (oldest) ttsCache.delete(oldest)
      }
      ttsCache.set(cacheKey, blob)
    } catch (err) {
      if (requestId !== activeRequestId) return
      console.warn('Sarvam TTS unavailable, falling back to browser speech:', err)
    }
  }

  if (blob) {
    try {
      const result = await playSarvamBlob(blob, requestId, options?.shouldContinue)
      if (result === 'played' || result === 'cancelled') return
      if (result === 'blocked' && typeof window !== 'undefined') {
        // Retry once on the next user interaction if still relevant
        const retry = () => {
          clearPendingUnlock()
          if (requestId !== activeRequestId) return
          if (options?.shouldContinue && !options.shouldContinue()) return
          useCampusStore.setState({ mentorSpeaking: true })
          void playSarvamBlob(blob, requestId, options?.shouldContinue).catch(() => {
            if (requestId === activeRequestId) useCampusStore.setState({ mentorSpeaking: false })
          })
        }
        const events = ['pointerdown', 'keydown'] as const
        events.forEach((evt) => window.addEventListener(evt, retry, { once: true }))
        pendingUnlockCleanup = () => {
          events.forEach((evt) => window.removeEventListener(evt, retry))
        }
        return
      }
    } catch (err) {
      if (requestId !== activeRequestId) return
      console.warn('Sarvam audio playback failed:', err)
    }
  }

  if (
    options?.allowFallback !== false &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    (!options?.shouldContinue || options.shouldContinue())
  ) {
    const utter = new SpeechSynthesisUtterance(clean.slice(0, 800))
    utter.rate = 1.03
    utter.pitch = 1.05
    utter.onend = () => {
      if (requestId === activeRequestId) useCampusStore.setState({ mentorSpeaking: false })
    }
    utter.onerror = () => {
      if (requestId === activeRequestId) useCampusStore.setState({ mentorSpeaking: false })
    }
    window.speechSynthesis.speak(utter)
  } else if (requestId === activeRequestId) {
    useCampusStore.setState({ mentorSpeaking: false })
  }
}
