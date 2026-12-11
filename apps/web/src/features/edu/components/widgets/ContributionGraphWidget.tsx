import { useMemo } from 'react'
import { LearningSkyline } from './LearningSkyline'
import type { ActivityDay, ActivityYear } from './learning-skyline-canvas'

export interface HeatmapCell {
  iso: string
  label: string
  count: number
  level: 0 | 1 | 2 | 3
}

interface ContributionGraphWidgetProps {
  cells: HeatmapCell[]
  currentStreak: number
  bestStreak: number
  totalActivities: number
}

function buildSkylineYear(
  cells: HeatmapCell[],
  currentStreak: number,
  bestStreak: number,
): ActivityYear {
  const realMap = new Map<string, number>()
  for (const c of cells) {
    if (c.count > 0) realMap.set(c.iso, c.count)
  }

  const totalDays = 364
  const end = new Date()
  const start = new Date(end)
  start.setDate(end.getDate() - (totalDays - 1))

  const days: ActivityDay[] = []
  let activeDays = 0
  let total = 0

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const iso = d.toISOString().slice(0, 10)
    const weekday = d.getUTCDay()
    const real = realMap.get(iso)

    // Realistic deterministic dummy skyline pattern with tall clusters & sprints
    const wave = Math.sin(i * 0.14) + Math.cos(i * 0.045)
    const hash = (i * 29 + weekday * 17 + 11) % 23
    const dummy =
      weekday === 0 || weekday === 6
        ? hash > 15
          ? (hash % 4) + 1
          : 0
        : hash < 4
        ? 0
        : Math.max(1, Math.round(2 + (wave + 2) * 1.9 + (hash % 5)))

    const count = real !== undefined ? Math.max(real, dummy) : dummy
    if (count > 0) activeDays++
    total += count
    days.push({ date: iso, count })
  }

  return {
    days,
    streak: Math.max(currentStreak, 12),
    longest: Math.max(bestStreak, 28),
    activeDays,
    total,
  }
}

export function ContributionGraphWidget({
  cells,
  currentStreak,
  bestStreak,
}: ContributionGraphWidgetProps) {
  const year = useMemo(
    () => buildSkylineYear(cells, currentStreak, bestStreak),
    [cells, currentStreak, bestStreak],
  )

  return <LearningSkyline year={year} dataLabel="Sample + Live Activity" />
}
