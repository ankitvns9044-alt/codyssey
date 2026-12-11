export interface ActivityDay {
  date: string
  count: number
}

export interface ActivityYear {
  days: ActivityDay[]
  streak: number
  longest: number
  activeDays: number
  total: number
}

export function dayTime(date: string): number {
  return Date.parse(`${date}T00:00:00Z`)
}

export const SKYLINE_LEVELS = [
  '#f3e2d5',
  '#ffd8be',
  '#ffae70',
  '#ff6f61',
  '#d93829',
] as const

export const SKYLINE_TODAY = '#f4b942'
export const SKYLINE_ANGLE = 14

type Point = [number, number]
type Tile = { index: number; faces: Point[][] }

function shade(color: string, factor: number): string {
  const hex = Number.parseInt(color.slice(1), 16)
  const rgb = [hex >> 16, (hex >> 8) & 255, hex & 255]
  return `rgb(${rgb.map((channel) => Math.round(channel * factor)).join(',')})`
}

function tileColors(top: string) {
  return { top, sideX: shade(top, 0.78), sideZ: shade(top, 0.62) }
}

const levelColors = SKYLINE_LEVELS.map(tileColors)
const todayColors = tileColors(SKYLINE_TODAY)

function contains(polygon: Point[], [x, y]: Point): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const ptA = polygon[i]
    const ptB = polygon[j]
    if (!ptA || !ptB) continue
    const [ax, ay] = ptA
    const [bx, by] = ptB
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      inside = !inside
    }
  }
  return inside
}

export function createSkylineRenderer(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  days: ActivityDay[],
) {
  const firstDay = days[0]
  const firstWeekday = firstDay
    ? (new Date(dayTime(firstDay.date)).getUTCDay() + 6) % 7
    : 0
  const columns = Math.max(1, Math.ceil((days.length + firstWeekday) / 7))
  const monthFormat = new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    timeZone: 'UTC',
  })

  const tiles = days.map(({ date, count }, index) => ({
    index,
    x: Math.floor((index + firstWeekday) / 7) - (columns - 1) / 2,
    z: ((index + firstWeekday) % 7) - 3,
    height: count ? 0.5 + Math.min(count, 13) * 0.85 : 0.18,
    color: count >= 9 ? 4 : count >= 6 ? 3 : count >= 3 ? 2 : count > 0 ? 1 : 0,
    month: date.endsWith('-01') ? monthFormat.format(dayTime(date)) : null,
  }))

  const tallest = Math.max(1, ...tiles.map((tile) => tile.height))
  const ordered = tiles.slice()
  let width = 0
  let height = 0
  let dpr = 1
  let faces: Tile[] = []
  let emptyColors = levelColors[0]!
  let labelColor = '#6b5f57'

  function size() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    dpr = Math.min(2, window.devicePixelRatio || 1)
    const pixelWidth = Math.round(width * dpr)
    const pixelHeight = Math.round(height * dpr)
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight
  }

  function theme() {
    const styles = getComputedStyle(canvas)
    emptyColors = tileColors(
      styles.getPropertyValue('--skyline-empty').trim() || SKYLINE_LEVELS[0],
    )
    labelColor = styles.getPropertyValue('--skyline-muted').trim() || '#6b5f57'
  }

  function draw(yaw: number, highlighted: number) {
    if (!width || !height) return
    const angle = (yaw * Math.PI) / 180
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const pitch = 0.33
    const lift = 0.61
    const xSpan = columns * Math.abs(cos) + 9 * Math.abs(sin)
    const groundDepth = (columns * Math.abs(sin) + 10 * Math.abs(cos)) * pitch
    const scale = Math.min(
      (width - 24) / xSpan,
      (height - 34) / (groundDepth + tallest * lift),
      24,
    )
    if (scale <= 0) return
    const baseline = (height + tallest * lift * scale) / 2 - 5

    const project = (x: number, y: number, z: number): Point => [
      width / 2 + (x * cos - z * sin) * scale,
      baseline + ((x * sin + z * cos) * pitch - y * lift) * scale,
    ]

    function paint(points: Point[], color: string, outline?: string) {
      const start = points[0]
      if (!start) return
      context.beginPath()
      context.moveTo(start[0], start[1])
      for (let index = 1; index < points.length; index++) {
        const pt = points[index]
        if (pt) context.lineTo(pt[0], pt[1])
      }
      context.closePath()
      context.fillStyle = color
      context.fill()
      if (outline) {
        context.strokeStyle = outline
        context.lineWidth = 1.5
        context.stroke()
      }
    }

    context.setTransform(dpr, 0, 0, dpr, 0, 0)
    context.clearRect(0, 0, width, height)
    ordered.sort(
      (first, second) => (first.x - second.x) * sin + (first.z - second.z) * cos,
    )

    faces = ordered.map(({ index, x, z, height: h, color: level }) => {
      const left = x - 0.38
      const right = x + 0.38
      const back = z - 0.38
      const front = z + 0.38
      const today = index === tiles.length - 1
      const colors = today
        ? todayColors
        : level === 0
          ? emptyColors
          : (levelColors[level] ?? emptyColors)
      const nearX = sin > 0 ? right : left
      const nearZ = cos > 0 ? front : back
      const sideX = [
        project(nearX, 0, back),
        project(nearX, 0, front),
        project(nearX, h, front),
        project(nearX, h, back),
      ]
      const sideZ = [
        project(left, 0, nearZ),
        project(right, 0, nearZ),
        project(right, h, nearZ),
        project(left, h, nearZ),
      ]
      const top = [
        project(left, h, back),
        project(right, h, back),
        project(right, h, front),
        project(left, h, front),
      ]
      paint(sideX, colors.sideX)
      paint(sideZ, colors.sideZ)
      paint(top, colors.top, index === highlighted ? labelColor : undefined)
      return { index, faces: [top, sideZ, sideX] }
    })

    context.fillStyle = labelColor
    context.font = '600 10px Inter, system-ui, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'top'
    const placedLabels: Point[] = []
    for (const tile of tiles) {
      if (!tile.month) continue
      const [x, y] = project(tile.x, 0, cos >= 0 ? 4.6 : -4.6)
      if (
        x < 13 ||
        x > width - 13 ||
        placedLabels.some(
          ([px, py]) => Math.abs(px - x) < 25 && Math.abs(py - y) < 12,
        )
      ) {
        continue
      }
      context.fillText(tile.month, x, y + 4)
      placedLabels.push([x, y])
    }
  }

  function pick(point: Point): number {
    for (let index = faces.length - 1; index >= 0; index--) {
      const tile = faces[index]
      if (tile && tile.faces.some((polygon) => contains(polygon, point))) {
        return tile.index
      }
    }
    return -1
  }

  return { draw, pick, size, theme }
}
