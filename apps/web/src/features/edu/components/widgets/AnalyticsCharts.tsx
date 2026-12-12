import { Component, useMemo, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Line, OrbitControls, OrthographicCamera } from '@react-three/drei'
import { ExtrudeGeometry, Shape } from 'three'
import type { ImprovementPoint } from '../../types/debugging'
import './AnalyticsCharts.css'

const steps = [
  { name: 'Explore', detail: 'Enter the campus and pick a district.', color: '#bfe8d0', height: 0.85 },
  { name: 'Understand', detail: 'Learn through interactive examples.', color: '#ffc95f', height: 1.075 },
  { name: 'Experiment', detail: 'Write and debug code in the lab.', color: '#f3a49b', height: 1.3 },
  { name: 'Teach', detail: 'Explain concepts to an AI student.', color: '#dcd7f5', height: 1.48 },
  { name: 'Prove', detail: 'Solve a fresh problem on your own.', color: '#7cc4a0', height: 1.675 },
  { name: 'Master', detail: 'Demonstrate what you can do independently.', color: '#2f7a57', height: 1.825 },
] as const

const fallback = <p className="analytics-scene-fallback">3D is unavailable. Select an item below to read its details.</p>

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? fallback : this.props.children
  }
}

function Scene({ children, mode = 'journey' }: { children: ReactNode; mode?: 'journey' | 'trend' }) {
  const [revision, setRevision] = useState(0)
  const journey = mode === 'journey'
  return (
    <div className={`analytics-scene analytics-scene--${mode}`}>
      <div className="analytics-scene-controls">
        <span>Drag to rotate</span>
        <button type="button" onClick={() => setRevision((value) => value + 1)}>Reset view</button>
      </div>
      <div className="analytics-canvas" aria-hidden="true">
        <SceneBoundary key={revision}>
          <Canvas
            dpr={[1, 1.5]}
            frameloop="demand"
            fallback={fallback}
          >
            <ChartCamera journey={journey} />
            <hemisphereLight args={['#fffaf0', '#828996', 2]} />
            <directionalLight position={[3, 7, 4]} intensity={2.2} />
            <OrbitControls
              enableDamping={false}
              enablePan={false}
              enableZoom={false}
              minPolarAngle={0.3}
              maxPolarAngle={Math.PI / 2.05}
              target={[0, journey ? 0.75 : 0.8, 0]}
            />
            {children}
          </Canvas>
        </SceneBoundary>
      </div>
    </div>
  )
}

function ChartCamera({ journey }: { journey: boolean }) {
  const size = useThree((state) => state.size)
  const zoom = Math.max(1, Math.min(size.width / (journey ? 4.2 : 5.2), size.height / (journey ? 3.65 : 2.6)))
  return <OrthographicCamera makeDefault position={journey ? [4.6, 4.2, 5.6] : [1.8, 3, 7]} zoom={zoom} />
}

function JourneyWedge({ step, index, active, select }: { step: typeof steps[number]; index: number; active: boolean; select: () => void }) {
  const args = useMemo<ConstructorParameters<typeof ExtrudeGeometry>>(() => {
    const end = (-70 - index * 50) * Math.PI / 180
    const start = end - 46 * Math.PI / 180
    const shape = new Shape()
    shape.absarc(0, 0, 1.75, start, end, false)
    shape.lineTo(0.78 * Math.cos(end), 0.78 * Math.sin(end))
    shape.absarc(0, 0, 0.78, end, start, true)
    shape.closePath()
    return [shape, { depth: step.height, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 24 }]
  }, [index, step.height])

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position-y={active ? 0.16 : 0} onClick={select}>
      <extrudeGeometry args={args} />
      <meshStandardMaterial color={step.color} roughness={0.52} />
    </mesh>
  )
}

export function LearningJourneyChart() {
  const [selected, setSelected] = useState(0)
  const active = steps[selected] ?? steps[0]
  return (
    <section className="ph-widget-card analytics-chart" aria-label="Learning journey">
      <header>
        <h2>Learning journey</h2>
        <p>Explore the six stages of learning on campus.</p>
      </header>
      <Scene>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position-y={-0.045}>
          <ringGeometry args={[1.92, 1.945, 80]} />
          <meshBasicMaterial color="#609685" transparent opacity={0.45} />
        </mesh>
        {steps.map((step, index) => (
          <JourneyWedge key={step.name} step={step} index={index} active={index === selected} select={() => setSelected(index)} />
        ))}
      </Scene>
      <div className="analytics-options" role="group" aria-label="Learning stages">
        {steps.map((step, index) => (
          <button key={step.name} type="button" aria-pressed={index === selected} onClick={() => setSelected(index)}>
            <span className="analytics-swatch" style={{ background: step.color }} />
            {step.name}
          </button>
        ))}
      </div>
      <p className="analytics-detail" aria-live="polite"><strong>{active.name}</strong> · {active.detail}</p>
    </section>
  )
}

export function DebuggingTrendChart({ points }: { points: ImprovementPoint[] }) {
  const [selected, setSelected] = useState<number | null>(null)
  const recent = points.slice(-12)
  const activeIndex = Math.min(selected ?? recent.length - 1, recent.length - 1)
  const positions = recent.map<[number, number, number]>((point, index) => [
    recent.length === 1 ? 0 : 4.4 * (index / (recent.length - 1) - 0.5),
    1.8 * Math.min(100, Math.max(0, point.cumulative_solve_rate)) / 100,
    0,
  ])
  const active = recent[activeIndex]

  return (
    <section className="ph-widget-card analytics-chart" aria-label="Debugging solve rate">
      <header>
        <h2>Debugging solve rate</h2>
        <p>How often you solved a challenge across your recent attempts.</p>
      </header>
      {active ? (
        <>
          <Scene mode="trend">
            <gridHelper args={[4.8, 12, '#7590a3', '#9cb1bf']} position-y={-0.01} scale-z={0.36} />
            {positions.length > 1 && <Line points={positions} color="#2887db" lineWidth={2.5} />}
            {positions.map(([x, y], index) => {
              const color = recent[index]?.solved ? '#27ae83' : '#db647c'
              return (
                <group key={index} position-x={x} onClick={() => setSelected(index)}>
                  <mesh position-y={y / 2}>
                    <boxGeometry args={[0.18, Math.max(0.025, y), 0.22]} />
                    <meshStandardMaterial color={color} transparent opacity={index === activeIndex ? 1 : 0.6} />
                  </mesh>
                  <mesh position-y={y}>
                    <sphereGeometry args={[index === activeIndex ? 0.13 : 0.085, 16, 12]} />
                    <meshStandardMaterial color={color} />
                  </mesh>
                </group>
              )
            })}
          </Scene>
          <div className="analytics-options" role="group" aria-label="Recorded debugging attempts">
            {recent.map((point, index) => (
              <button key={index} type="button" aria-pressed={index === activeIndex} onClick={() => setSelected(index)}>
                <span className="analytics-swatch" style={{ background: point.solved ? '#27ae83' : '#db647c' }} />
                {index + 1} · {Math.round(point.cumulative_solve_rate)}%
              </button>
            ))}
          </div>
          <p className="analytics-detail" aria-live="polite">
            <strong>{active.challenge_title}</strong> · {Math.round(active.cumulative_solve_rate)}% cumulative · {active.solved ? 'Solved' : 'Unsolved'}
          </p>
        </>
      ) : <p className="analytics-detail">Complete a debugging attempt to see your 3D trend.</p>}
    </section>
  )
}
