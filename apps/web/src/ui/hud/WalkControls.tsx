import { useState } from 'react'
import type { PointerEvent } from 'react'
import type { Action, SceneId } from '../../world/interactions/districtScenes'
import { queueJump, setTouchInput, setTouchStance } from '../../world/player/walkInput'

const ROOM_OPEN_LABELS: Record<Exclude<SceneId, 'campus'>, string> = {
  learn: 'Open Lesson',
  practice: 'Open Lab',
  teach: 'Open Studio',
  compete: 'Open Arena',
}

export function WalkControls({
  scene = 'campus',
  seated = false,
  action,
  onInteract,
  onOpenActivity,
}: {
  scene?: SceneId
  seated?: boolean
  action?: Action | undefined
  onInteract?: () => void
  onOpenActivity?: () => void
}) {
  const [offset, setOffset] = useState([0, 0])
  function update(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left - bounds.width / 2) / (bounds.width / 2)
    const z = (event.clientY - bounds.top - bounds.height / 2) / (bounds.height / 2)
    const limit = Math.max(1, Math.hypot(x, z))
    setTouchInput(x / limit, z / limit)
    setOffset([x / limit * 24, z / limit * 24])
  }
  function release() { setOffset([0, 0]); setTouchInput(0, 0) }

  return (
    <div className="walk-controls">
      <div className="walk-joystick" aria-hidden="true"
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); update(event) }}
        onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) update(event) }}
        onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}>
        <span style={{ transform: `translate(${offset[0]}px, ${offset[1]}px)` }} />
      </div>
      <div className="touch-actions">
        <button type="button" onClick={queueJump}>Jump</button>
        {scene === 'campus' ? (
          (['sprint', 'crouch'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setTouchStance(kind, true) }}
              onPointerUp={() => setTouchStance(kind, false)}
              onLostPointerCapture={() => setTouchStance(kind, false)}
              onPointerCancel={() => setTouchStance(kind, false)}
            >
              {kind === 'sprint' ? 'Sprint' : 'Crouch'}
            </button>
          ))
        ) : (
          <>
            <button
              type="button"
              disabled={!seated && !action}
              onClick={onInteract}
              title={seated ? 'Stand up (E)' : action ? `${action.label} (E)` : 'Walk near a desk or station'}
            >
              {seated ? 'Stand' : action?.id === 'sit' ? 'Sit' : action ? 'Use' : 'Sit'}
            </button>
            <button type="button" onClick={onOpenActivity}>
              {ROOM_OPEN_LABELS[scene]}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
