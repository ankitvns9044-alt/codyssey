import { useEffect, useRef, useState } from 'react'
import { Target } from 'lucide-react'

interface PrepSummaryProps {
  solvedCount: number
  totalCount: number
  easySolved: number
  mediumSolved: number
  hardSolved: number
  streakDays: number
  xp: number
}

function DonutChart({ solved, total }: { solved: number; total: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [count, setCount] = useState(0)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const size = 112
    canvas.width = size * dpr
    canvas.height = size * dpr
    canvas.style.width = `${size}px`
    canvas.style.height = `${size}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const cx = size / 2
    const cy = size / 2
    const r = 42
    const lw = 11
    const safeTotal = total > 0 ? total : 20
    const startTime = performance.now()
    const dur = 750
    let rafId = 0

    function draw(now: number) {
      if (!ctx) return
      const p = Math.min((now - startTime) / dur, 1)
      const ease = 1 - Math.pow(1 - p, 3)
      ctx.clearRect(0, 0, size, size)

      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(255, 111, 97, 0.18)'
      ctx.lineWidth = lw
      ctx.stroke()

      const sweep = Math.min(solved / safeTotal, 1) * Math.PI * 2 * ease
      if (sweep > 0) {
        ctx.beginPath()
        ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + sweep)
        ctx.strokeStyle = '#ff6f61'
        ctx.lineWidth = lw
        ctx.lineCap = 'round'
        ctx.stroke()
      }

      setCount(Math.round(solved * ease))
      if (p < 1) {
        rafId = requestAnimationFrame(draw)
      }
    }

    rafId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafId)
  }, [solved, total])

  return (
    <div className="ph-donut-container">
      <canvas ref={ref} />
      <div className="ph-donut-center">
        <span className="ph-donut-val">{count}</span>
        <span className="ph-donut-sub">/{total || 20}</span>
      </div>
    </div>
  )
}

export function PrepSummaryWidget({
  solvedCount,
  totalCount,
  easySolved,
  mediumSolved,
  hardSolved,
  streakDays,
  xp,
}: PrepSummaryProps) {
  const rows = [
    { label: 'Easy / Labs', solved: easySolved, total: Math.max(10, easySolved + 4), color: '#ff8748' },
    { label: 'Medium / DSA', solved: mediumSolved, total: Math.max(12, mediumSolved + 5), color: '#ffd36e' },
    { label: 'Hard / Debug', solved: hardSolved, total: Math.max(8, hardSolved + 3), color: '#ff6f61' },
  ]

  return (
    <div className="ph-widget-card">
      <div className="ph-widget-header">
        <div className="ph-widget-icon">
          <Target size={14} />
        </div>
        <span className="ph-widget-title">Prep summary</span>
        <span className="ph-widget-pill">{xp} XP</span>
      </div>

      <div className="ph-prep-top">
        <DonutChart solved={solvedCount} total={totalCount} />
        <div className="ph-diff-rows">
          {rows.map((row) => {
            const pct = Math.min(100, Math.round((row.solved / row.total) * 100))
            return (
              <div key={row.label} className="ph-diff-item">
                <div className="ph-diff-header">
                  <span>{row.label}</span>
                  <span>
                    {row.solved}/{row.total}
                  </span>
                </div>
                <div className="ph-diff-track">
                  <div className="ph-diff-fill" style={{ width: `${pct}%`, background: row.color }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="ph-widget-footer-meta">
        <span>{streakDays} day streak active</span>
        <span>Live progress</span>
      </div>
    </div>
  )
}
