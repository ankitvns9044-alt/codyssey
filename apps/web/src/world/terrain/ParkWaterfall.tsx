import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, DoubleSide, RepeatWrapping, SRGBColorSpace, type Mesh } from 'three'
import { useReducedMotion } from '../config/useReducedMotion'
import { blockout } from '../greybox/forms'

function createCurtainTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 128, 0)
    grad.addColorStop(0, '#58b4c0')
    grad.addColorStop(0.5, '#86dce6')
    grad.addColorStop(1, '#58b4c0')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 256)

    for (let i = 0; i < 20; i++) {
      const x = ((i * 29) % 116) + 6
      const y = (i * 47) % 220
      const w = 2 + (i % 3) * 2
      const h = 38 + (i % 4) * 16
      ctx.fillStyle = i % 2 === 0 ? 'rgba(240, 253, 255, 0.55)' : 'rgba(180, 242, 248, 0.35)'
      ctx.fillRect(x, y, w, h)
      if (y + h > 256) ctx.fillRect(x, y - 256, w, h)
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function ParkWaterfall({ at = [0, 0, -7.2] }: { at?: [number, number, number] }) {
  const reducedMotion = useReducedMotion()
  const texture = useMemo(() => createCurtainTexture(), [])
  const textureRef = useRef<CanvasTexture | null>(null)
  const rippleRef = useRef<Mesh>(null)

  useEffect(() => {
    textureRef.current = texture
    return () => {
      textureRef.current = null
      texture.dispose()
    }
  }, [texture])

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return
    if (textureRef.current) {
      textureRef.current.offset.y = (textureRef.current.offset.y + delta * 1.35) % 1
    }
    if (rippleRef.current) {
      const s = 1 + ((clock.elapsedTime * 0.7) % 1) * 0.35
      rippleRef.current.scale.set(s, s, 1)
    }
  })

  return (
    <group name="Knowledge Plaza Waterfall Fountain" position={at}>
      {/* Cut-stone rectangular catch basin */}
      <mesh position={[0, 0.14, 0.25]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.28, 1.35]} />
        <meshStandardMaterial color={blockout.stoneEdge} roughness={0.88} />
      </mesh>
      {/* Basin water surface */}
      <mesh position={[0, 0.29, 0.25]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[2.76, 1.02]} />
        <meshStandardMaterial color="#4ca3b0" roughness={0.18} metalness={0.08} />
      </mesh>
      {/* Animated ripple ring in basin */}
      <mesh ref={rippleRef} position={[0, 0.3, 0.2]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.35, 0.55, 24]} />
        <meshBasicMaterial color="#e6fbff" transparent opacity={0.5} />
      </mesh>
      {/* White foam strip at waterfall base */}
      <mesh position={[0, 0.31, -0.05]}>
        <boxGeometry args={[1.95, 0.06, 0.16]} />
        <meshBasicMaterial color="#eefcff" transparent opacity={0.78} />
      </mesh>

      {/* Architectural stone & slate backdrop wall */}
      <mesh position={[0, 1.12, -0.38]} castShadow receiveShadow>
        <boxGeometry args={[2.75, 2.24, 0.36]} />
        <meshStandardMaterial color={blockout.darkTimber} roughness={0.85} />
      </mesh>
      {/* Stepped slate cap & gold accent trim */}
      <mesh position={[0, 2.28, -0.34]} castShadow>
        <boxGeometry args={[2.95, 0.14, 0.48]} />
        <meshStandardMaterial color={blockout.roofEdge} roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.15, -0.18]}>
        <boxGeometry args={[2.5, 0.05, 0.06]} />
        <meshStandardMaterial color="#dfb761" roughness={0.5} metalness={0.25} />
      </mesh>

      {/* Upper & middle architectural weir shelves */}
      <mesh position={[0, 1.92, -0.12]} castShadow>
        <boxGeometry args={[2.1, 0.1, 0.32]} />
        <meshStandardMaterial color={blockout.stone} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.18, -0.06]} castShadow>
        <boxGeometry args={[2.25, 0.1, 0.38]} />
        <meshStandardMaterial color={blockout.stone} roughness={0.85} />
      </mesh>

      {/* Upper & lower falling water curtains */}
      <mesh position={[0, 1.56, 0.02]}>
        <planeGeometry args={[1.75, 0.72]} />
        <meshStandardMaterial map={texture} transparent opacity={0.88} roughness={0.2} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.74, 0.08]}>
        <planeGeometry args={[1.9, 0.88]} />
        <meshStandardMaterial map={texture} transparent opacity={0.88} roughness={0.2} side={DoubleSide} />
      </mesh>

      {/* Flanking low stone lantern bollards */}
      {([-1.75, 1.75] as const).map((lx) => (
        <group key={lx} position={[lx, 0, 0.2]}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.32, 0.5, 0.32]} />
            <meshStandardMaterial color={blockout.stoneEdge} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.58, 0]}>
            <boxGeometry args={[0.2, 0.16, 0.2]} />
            <meshStandardMaterial color="#ffd78c" emissive="#f59e0b" emissiveIntensity={0.65} />
          </mesh>
          <mesh position={[0, 0.73, 0]} castShadow>
            <coneGeometry args={[0.24, 0.16, 4]} />
            <meshStandardMaterial color={blockout.roofEdge} roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
