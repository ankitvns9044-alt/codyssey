import { lazy, Suspense, useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useCampusStore } from '../state/useCampusStore'
import { CampusHud } from '../ui/hud/CampusHud'
import { CampusMinimap } from '../ui/minimap/CampusMinimap'
import { WalkControls } from '../ui/hud/WalkControls'
import { ActivityDialog } from '../ui/hud/ActivityDialog'
import { campus } from '../world/config/campus'
import { objectives, roomExit, roomStation } from '../world/interactions/districtScenes'
import { useCampusGame } from '../world/interactions/useCampusGame'
import { graphicsPresets, isMotionReduced } from '../world/config/graphics'
import { useReducedMotion } from '../world/config/useReducedMotion'
import { RenderBoundary } from './RenderBoundary'
import { GameplaySettings } from '../ui/hud/GameplaySettings'
import { AvatarSelectorModal } from '../ui/hud/AvatarSelectorModal'
import { defaultLook, readLook, requestViewLock, saveLook, unlockView, type LookSettings } from '../world/player/lookInput'
import { isDashboardRoute, isLandingRoute } from '../features/edu/campusRouter'
import { ReverseClassroomInWorldBar } from '../features/edu/components/ReverseClassroomInWorldBar'
import { speakWithSarvam, stopMentorSpeech } from '../features/edu/services/mentorSpeech'
import { BoardEditorModal } from '../world/scene/classroom/BoardEditorModal'

const MENTOR_GREETING = 'Hi! Ready to explore? Come talk with me.'

const WorldViewport = lazy(() => import('../world/scene/WorldViewport'))
const StudentDashboard = lazy(() => import('../features/edu/components/StudentDashboard'))
const AIClassroom = lazy(() => import('../features/ai-classroom/App'))
const LandingPage = lazy(() => import('../features/landing/LandingPage'))

function ViewportError({ onRetry, message }: { onRetry: () => void; message: string }) {
  return (
    <div className="viewport-message">
      <p role="alert">{message}</p>
      <button type="button" onClick={onRetry}>Retry 3D view</button>
    </div>
  )
}

function Viewport({ onRetry }: { onRetry: () => void }) {
  const target = useCampusStore((state) => state.cameraTarget)
  const preset = useCampusStore((state) => state.graphicsPreset)
  const selectedAvatar = useCampusStore((state) => state.selectedAvatar)
  const avatarPickerOpen = useCampusStore((state) => state.avatarPickerOpen)
  const setSelectedAvatar = useCampusStore((state) => state.setSelectedAvatar)
  const setAvatarPickerOpen = useCampusStore((state) => state.setAvatarPickerOpen)
  const settings = graphicsPresets[preset]
  const systemMotion = useReducedMotion()
  const [status, setStatus] = useState<'loading' | 'ready' | 'lost'>('loading')
  const onReady = useCallback(() => setStatus('ready'), [])
  const onContextLost = useCallback(() => setStatus('lost'), [])
  const focus = useRef<HTMLDivElement>(null)
  const game = useCampusGame(focus)
  const { walk, scene, action, activity, loading } = game
  const [look, setLook] = useState(readLook)
  const [lock, setLock] = useState(false)
  const [panel, setPanel] = useState<'map' | 'settings' | null>(null)
  const boardEditorOpen = useCampusStore((s) => s.boardEditorOpen)
  const setBoardEditorOpen = useCampusStore((s) => s.setBoardEditorOpen)
  const mentorNearby = useCampusStore((s) => s.mentorNearby)
  const mentorSpeaking = useCampusStore((s) => s.mentorSpeaking)
  const showMentorPop = Boolean(walk && status === 'ready' && !loading && !activity && !panel && scene === 'campus' && !avatarPickerOpen && mentorNearby)

  useEffect(() => {
    if (!showMentorPop) return
    void speakWithSarvam(MENTOR_GREETING, {
      shouldContinue: () => useCampusStore.getState().mentorNearby,
    })
    return () => {
      stopMentorSpeech()
    }
  }, [showMentorPop])
  function changeLook(settings: LookSettings) { setLook(settings); saveLook(settings) }
  function closePanel() { setPanel(null); focus.current?.focus() }
  function resume() {
    const canvas = focus.current?.querySelector('canvas')
    if (canvas) requestViewLock(canvas)
    focus.current?.focus()
  }
  const reducedMotion = isMotionReduced(settings, systemMotion)
  const next = objectives.find(({ id }) => !game.progress.includes(id))
  const objective = next?.id
  useEffect(() => { useCampusStore.setState({ objective }) }, [objective])
  const onInteractKey = useEffectEvent((event: KeyboardEvent) => {
    if (status !== 'ready' || event.repeat || activity || loading || avatarPickerOpen ||
      (event.target instanceof HTMLElement && event.target.closest('select, input, textarea, dialog, [contenteditable]'))) return
    const key = event.key.toLowerCase()
    if (key === 'escape' && panel) { closePanel(); return }
    if (boardEditorOpen) {
      if (key === 'escape') setBoardEditorOpen(false)
      return
    }
    if (key === 'm') { unlockView(); setPanel(panel === 'map' ? null : 'map'); return }
    if (panel || !walk) return
    if (key === 'v') changeLook({ ...look, third: !look.third })
    if (key === 'e') game.interact()
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onInteractKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <div
      className="viewport-renderer"
      ref={focus}
      tabIndex={-1}
      data-scene={scene}
      data-perspective={!walk ? 'map' : look.third ? 'third' : 'first'}
      data-render-status={status}
      data-reduced-motion={isMotionReduced(settings, systemMotion)}
    >
      <Suspense>
        <WorldViewport target={target} settings={settings} onReady={onReady} onContextLost={onContextLost}
          walk={status === 'lost' ? null : walk} scene={scene} paused={loading || !!activity || !!panel || boardEditorOpen || avatarPickerOpen}
          reducedMotion={reducedMotion} onPosition={game.onPosition} seated={game.seated} view={{
            settings: look, onLock: setLock, onActivate: game.interact,
          }} />
      </Suspense>
      {walk && status === 'ready' && !loading && !activity && !panel && !avatarPickerOpen && !boardEditorOpen && <span className="crosshair" aria-hidden="true" />}
      {status === 'ready' && !loading && !activity && !panel && !avatarPickerOpen && !boardEditorOpen && (
        <div className="walk-overlay">
          {walk ? <>
            {scene === 'campus' ? <>
              {!lock && <button className="mouse-resume" type="button" onClick={resume}>Resume mouse look</button>}
              <button type="button" onClick={() => { unlockView(); setPanel('map') }}>Map</button>
              <button type="button" onClick={() => { unlockView(); setPanel('settings') }}>Settings</button>
              <button type="button" onClick={game.inspect}>Inspect campus</button>
              <button type="button" onClick={() => game.start(campus.spawn.position)}>Reset to spawn</button>
              <label>Go to district <select value="" onChange={(event) => {
                const choice = event.currentTarget.value
                if (choice === 'guide') {
                  const [x, y, z] = campus.spawn.guide
                  game.start([x - 1.3, y, z + 0.8])
                }
                else if (choice === 'mentor') {
                  const [x, y, z] = campus.spawn.mentor
                  game.start([x + 1.5, y, z + 1.1])
                }
                else if (choice === 'plaza') game.start([0, 0, 7])
                else if (choice === 'west-bridge') game.start(campus.pathNodes['west-south'])
                else if (choice === 'east-bridge') game.start(campus.pathNodes['east-south'])
                else {
                  const district = campus.districts.find(({ id }) => id === choice)
                  if (district) game.start(district.interaction.center)
                }
              }}>
                <option value="" disabled>Choose destination</option>
                {campus.districts.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                <option value="mentor">Astra · AI Mentor</option>
                <option value="plaza">Knowledge Plaza</option>
                <option value="guide">Hikari · South Gate</option>
                <option value="west-bridge">West bridge approach</option><option value="east-bridge">East bridge approach</option>
              </select></label>
            </> : <>
              {!lock && <button className="mouse-resume" type="button" onClick={resume}>Resume mouse look</button>}
              <button type="button" onClick={() => game.start(roomStation)}>Go to station</button>
              <button type="button" onClick={() => game.start(roomExit)}>Go to exit</button>
              <button type="button" onClick={() => game.exitRoom(false)}>Exit to campus</button>
              <button type="button" onClick={() => game.exitRoom(true)}>Return to spawn</button>
              <button type="button" onClick={() => { unlockView(); setBoardEditorOpen(true) }}>Edit Board</button>
            </>}
            {action && (
              <button type="button" className="action-button" onClick={() => { game.interact(); focus.current?.focus() }}>
                {action.label} <kbd>E</kbd>
              </button>
            )}
            <WalkControls
              scene={scene}
              seated={Boolean(game.seated)}
              action={action}
              onInteract={() => { game.interact(); focus.current?.focus() }}
              onOpenActivity={() => { unlockView(); game.openStationActivity() }}
            />
          </> : <button type="button" onClick={() => game.start(campus.spawn.position)}>Walk campus</button>}
        </div>
      )}
      {panel && <div className="viewport-message gameplay-panel">
        {panel === 'map' ? <section><h2>Campus map</h2><CampusMinimap />
          <p>Use the district selector in exploration for direct navigation.</p></section>
          : <GameplaySettings settings={look} update={changeLook} reset={() => changeLook(defaultLook)} />}
        <button type="button" onClick={closePanel}>Return to exploration</button>
      </div>}
      {walk && status === 'ready' && scene === 'campus' && <div className="quest-tracker">
        <strong>Knowledge Campus</strong>
        <span>Journey of Knowledge · {game.progress.length}/{objectives.length}</span>
        <span>{next?.label ?? 'Exploration complete'}</span>
      </div>}
      {showMentorPop && (
        <aside className="mentor-chat-pop" aria-label="Astra AI Mentor greeting">
          <div className="mentor-chat-header">
            <span className="mentor-chat-dot" aria-hidden="true" />
            <strong>Astra · AI Mentor</strong>
            <button
              type="button"
              className="mentor-chat-voice"
              aria-label={mentorSpeaking ? 'Stop mentor voice' : 'Hear mentor greeting'}
              title={mentorSpeaking ? 'Stop voice' : 'Speak with Sarvam AI'}
              onClick={() => {
                if (mentorSpeaking) stopMentorSpeech()
                else void speakWithSarvam(MENTOR_GREETING)
              }}
            >
              {mentorSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>
          <p className="mentor-chat-msg">{MENTOR_GREETING}</p>
          {action?.id === 'talk' && action.station === 'mentor' ? (
            <button
              type="button"
              className="mentor-chat-btn"
              onClick={() => {
                stopMentorSpeech()
                unlockView()
                game.interact()
              }}
            >
              Talk to Mentor <kbd>E</kbd>
            </button>
          ) : (
            <span className="mentor-chat-hint">Step closer to chat</span>
          )}
        </aside>
      )}
      {loading && <p className="viewport-message" role="status">Entering district…</p>}
      {game.error && <p className="scene-error" role="alert">{game.error}</p>}
      {activity && (
        <ActivityDialog
          key={activity}
          station={activity}
          skipGreeting={game.directActivity}
          onClose={game.closeActivity}
        />
      )}
      {boardEditorOpen && scene !== 'campus' && (
        <BoardEditorModal
          room={scene}
          onClose={() => {
            setBoardEditorOpen(false)
            focus.current?.focus()
          }}
        />
      )}
      {walk && status === 'ready' && !loading && !activity && !panel && !boardEditorOpen && !avatarPickerOpen && scene === 'teach' && (
        <ReverseClassroomInWorldBar onOpenFullStudio={() => {
          unlockView()
          game.openStationActivity()
        }} />
      )}
      {status === 'loading' && <p className="viewport-message" role="status">Loading 3D view…</p>}
      {status === 'lost' && <ViewportError message="The browser lost the 3D view." onRetry={onRetry} />}
      {avatarPickerOpen && (
        <AvatarSelectorModal
          initialAvatar={selectedAvatar}
          reducedMotion={reducedMotion}
          onConfirm={(avatarId) => {
            setSelectedAvatar(avatarId)
            setAvatarPickerOpen(false)
            if (!look.third) changeLook({ ...look, third: true })
            focus.current?.focus()
          }}
          onCancel={() => {
            setAvatarPickerOpen(false)
            focus.current?.focus()
          }}
        />
      )}
    </div>
  )
}

export default function App() {
  const antialias = useCampusStore((state) => graphicsPresets[state.graphicsPreset].antialias)
  const mapScene = useCampusStore((state) => state.mapPlayer?.scene ?? 'campus')
  const [attempt, setAttempt] = useState(0)
  const [pathname, setPathname] = useState(() => window.location.pathname)
  const retry = () => setAttempt((count) => count + 1)

  useEffect(() => {
    const syncRoute = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', syncRoute)
    window.addEventListener('codyssey:route', syncRoute)
    return () => {
      window.removeEventListener('popstate', syncRoute)
      window.removeEventListener('codyssey:route', syncRoute)
    }
  }, [])

  if (isLandingRoute(pathname)) {
    return (
      <Suspense fallback={<div className="viewport-message" role="status">Loading CODYSSEY…</div>}>
        <LandingPage />
      </Suspense>
    )
  }

  if (pathname.replace(/\/+$/, '') === '/ai-classroom') {
    return (
      <Suspense fallback={<div className="viewport-message" role="status">Loading AI Classroom…</div>}>
        <AIClassroom />
      </Suspense>
    )
  }

  if (isDashboardRoute(pathname)) {
    return (
      <Suspense fallback={<div className="viewport-message" role="status">Loading Student Dashboard…</div>}>
        <StudentDashboard />
      </Suspense>
    )
  }

  return (
    <div className="campus-shell">
      <CampusHud />
      <main className="campus-workspace" aria-label="3D campus greybox">
        <section className="campus-viewport" aria-label="Campus viewport">
          <RenderBoundary
            key={`${antialias}-${attempt}`}
            fallback={<ViewportError message="The 3D view couldn’t start. Check that your browser supports WebGL 2." onRetry={retry} />}
          >
            <Viewport onRetry={retry} />
          </RenderBoundary>
        </section>
        {mapScene === 'campus' && (
          <footer className="campus-tools">
            <div className="viewport-caption">
              <p>Campus greybox</p>
              <p>{campus.dimensions.width} × {campus.dimensions.depth} units</p>
            </div>
            <CampusMinimap />
          </footer>
        )}
      </main>
    </div>
  )
}
