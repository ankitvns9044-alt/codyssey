import { useEffect, useRef, type ReactNode } from 'react'

const pinQuery = '(min-width: 760px) and (min-height: 850px)'
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const smoothstep = (value: number) => value * value * (3 - 2 * value)

export function CardDeal({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return

    const slots = Array.from(stage.querySelectorAll<HTMLElement>('[data-deal-slot]'))
    const pinned = window.matchMedia(pinQuery)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let active = true
    let previousTime = 0
    const displayed = new Map<HTMLElement, number>()

    function render(now: number) {
      frame = 0
      if (!active || !section || !stage || reduced.matches) return

      const desktop = pinned.matches
      const bounds = section.getBoundingClientRect()
      const top = desktop ? Number.parseFloat(getComputedStyle(stage).top) || 0 : 0
      const progress = clamp((top - bounds.top) / Math.max(1, bounds.height - stage.offsetHeight))
      const targets = slots.map((slot, index) => clamp(desktop
        ? (progress - 0.02 - index * 0.12) / 0.47
        : (window.innerHeight * 0.98 - slot.getBoundingClientRect().top) / Math.min(240, window.innerHeight * 0.35)))
      const elapsed = previousTime ? Math.min(now - previousTime, 50) : 16
      const blend = 1 - Math.exp(-elapsed / 52)
      let settling = false
      let landed = 0

      slots.forEach((slot, index) => {
        const target = targets[index] ?? 0
        const current = displayed.get(slot) ?? target
        const t = Math.abs(target - current) < 0.004 ? target : current + (target - current) * blend
        displayed.set(slot, t)
        settling ||= t !== target

        const lift = (1 - t) ** 2.25
        const side = index % 2 === 0 ? -1 : 1

        slot.style.setProperty('--deal-x', `${side * lift * (desktop ? 102 : 24)}px`)
        slot.style.setProperty('--deal-y', `${lift * (desktop ? 210 : 60)}px`)
        slot.style.setProperty('--deal-turn', `${side * lift * (desktop ? -56 : -36)}deg`)
        slot.style.setProperty('--deal-roll', `${side * lift * -21}deg`)
        slot.style.setProperty('--deal-pitch', `${lift * 25}deg`)
        slot.style.setProperty('--deal-curl', `${side * lift * 40}deg`)
        slot.style.setProperty('--deal-visible', String(smoothstep(clamp(t / 0.5))))
        slot.style.setProperty('--deal-pointer', t < 0.98 ? 'none' : 'auto')
        const light = smoothstep(clamp(t / 0.48)) * (1 - smoothstep(clamp((t - 0.52) / 0.48)))
        slot.style.setProperty('--deal-light', String(light * 0.75))
        slot.style.setProperty('--deal-bar', String(smoothstep(clamp((t - 0.46) / 0.54))))
        landed += smoothstep(clamp((t - 0.32) / 0.68))
      })

      stage.style.setProperty('--deal-glow', String(desktop ? 0.2 + (landed / slots.length) * 0.8 : 0.7))
      previousTime = settling ? now : 0
      if (settling) schedule()
    }


    function schedule() {
      if (active && !reduced.matches && !frame) frame = requestAnimationFrame(render)
    }

    function syncMotion() {
      if (reduced.matches) {
        cancelAnimationFrame(frame)
        frame = 0
        displayed.clear()
        previousTime = 0
        delete section?.dataset.dealMotion
      } else if (section) {
        section.dataset.dealMotion = 'on'
        schedule()
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      active = entry?.isIntersecting ?? false
      if (!active) {
        displayed.clear()
        previousTime = 0
      }
      schedule()
    }, { rootMargin: '160px 0px' })
    const resizeObserver = new ResizeObserver(schedule)
    observer.observe(section)
    resizeObserver.observe(stage)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    reduced.addEventListener('change', syncMotion)
    syncMotion()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      reduced.removeEventListener('change', syncMotion)
    }
  }, [])

  return (
    <section ref={sectionRef} id="research" className="research-deal" aria-labelledby="research-title">
      <div
        ref={stageRef}
        className="research-deal-stage"
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse' || !sectionRef.current?.dataset.dealMotion) return
          const rect = event.currentTarget.getBoundingClientRect()
          event.currentTarget.style.setProperty('--glow-x', `${((event.clientX - rect.left) / rect.width) * 100}%`)
        }}
        onPointerLeave={(event) => event.currentTarget.style.removeProperty('--glow-x')}
      >
        <div className="research-deal-inner">
          {heading}
          <div className="research-grid">
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}
