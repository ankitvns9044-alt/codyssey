import { useGLTF } from '@react-three/drei'
import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshStandardMaterial, type Group, type Mesh, type Object3D } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { RenderBoundary } from '../../app/RenderBoundary'
import type { Point3 } from '../config/types'
import { useCampusStore } from '../../state/useCampusStore'

const MENTOR_MODEL_URL = `${import.meta.env.BASE_URL}assets/characters/pip_gold_peach.glb`
const GREET_ENTER_DIST = 4.5
const GREET_EXIT_DIST = 5.5
const LOOK_DIST = 7.5
const WAVE_DURATION = 2.6

interface MentorNpcProps {
  at: Point3
  defaultYaw?: number
  playerPosRef?: MutableRefObject<Point3>
  reduced?: boolean
}

interface RigParts {
  body: Object3D | null
  head: Object3D | null
  armL: Object3D | null
  armR: Object3D | null
  bodyRestY: number
}

// Japanese campus palette (matches world/greybox/forms.tsx blockout)
const JAPANESE_THEME_COLORS: Record<string, { color: string; emissive?: string; emissiveIntensity?: number }> = {
  // Haori / Kimono robe & sleeves (slate-teal, warm washi, vermilion sash)
  Body_orange: { color: '#30484c' },
  Body_sand: { color: '#d8c5a4' },
  Body_cream: { color: '#f2eadb' },
  Body_brown: { color: '#b74438' },
  Body_choc: { color: '#261e1d' },
  Body_white: { color: '#f7f3ea' },
  ArmL_red: { color: '#30484c' },
  ArmL_sand: { color: '#d8c5a4' },
  ArmL_cream: { color: '#f2eadb' },
  ArmR_red: { color: '#30484c' },
  ArmR_sand: { color: '#d8c5a4' },
  ArmR_cream: { color: '#f2eadb' },
  // Hakama & wooden sandals/boots
  LegL_sand: { color: '#21373c' },
  LegL_brown: { color: '#6c4d3e' },
  LegL_choc: { color: '#261e1d' },
  LegR_sand: { color: '#21373c' },
  LegR_brown: { color: '#6c4d3e' },
  LegR_choc: { color: '#261e1d' },
  // Traditional bamboo & slate kasa hat with temple gold trim
  Hat_sand: { color: '#8a6849' },
  Hat_orange: { color: '#30484c' },
  Hat_face: { color: '#dfb761' },
  Hat_navy: { color: '#21373c' },
  // Head hair/headband accents (preserve eyes & face expression)
  Head_orange: { color: '#30484c' },
  Head_brown: { color: '#b74438' },
  Head_sand: { color: '#21373c' },
  // Timber & vermilion scroll/lantern backpack
  Backpack_sand: { color: '#6c4d3e' },
  Backpack_cream: { color: '#d8c5a4' },
  Backpack_brown: { color: '#453736' },
  Backpack_choc: { color: '#261e1d' },
  Backpack_orange: { color: '#b74438' },
  Backpack_red: { color: '#b74438' },
  Backpack_cyan: { color: '#5eead4', emissive: '#14b8a6', emissiveIntensity: 0.45 },
  Backpack_white: { color: '#f7f3ea' },
}

function applyJapaneseMaterialTheme(material: MeshStandardMaterial): MeshStandardMaterial {
  const theme = JAPANESE_THEME_COLORS[material.name]
  if (!theme) return material
  const clonedMat = material.clone()
  clonedMat.color.set(theme.color)
  if (theme.emissive) {
    clonedMat.emissive.set(theme.emissive)
    clonedMat.emissiveIntensity = theme.emissiveIntensity ?? 0.4
  }
  return clonedMat
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current + Math.PI) % (Math.PI * 2)
  if (diff < 0) diff += Math.PI * 2
  return diff - Math.PI
}

function MentorFallbackMesh() {
  return (
    <group>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.23, 0.48, 14]} />
        <meshStandardMaterial color="#162036" roughness={0.42} />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <sphereGeometry args={[0.2, 16, 14]} />
        <meshStandardMaterial color="#e8c3a5" roughness={0.62} />
      </mesh>
    </group>
  )
}

function JapaneseMentorAccents({
  bodyOffsetRef,
  headRotRef,
}: {
  bodyOffsetRef: MutableRefObject<number>
  headRotRef: MutableRefObject<{ x: number; y: number; z: number }>
}) {
  const obiRef = useRef<Group>(null)
  const headbandRef = useRef<Group>(null)

  useFrame(() => {
    if (obiRef.current) {
      obiRef.current.position.y = bodyOffsetRef.current
    }
    if (headbandRef.current) {
      headbandRef.current.rotation.set(
        headRotRef.current.x,
        headRotRef.current.y,
        headRotRef.current.z,
      )
    }
  })

  return (
    <group>
      {/* Vermilion & gold Obi waist sash + knot */}
      <group ref={obiRef} position={[0, 0.3, 0]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[0.64, 0.1, 0.48]} />
          <meshStandardMaterial color="#b74438" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.06, 0.25]} castShadow>
          <boxGeometry args={[0.15, 0.08, 0.06]} />
          <meshStandardMaterial color="#dfb761" roughness={0.45} metalness={0.25} />
        </mesh>
        {/* Hanging Omamori lucky charm on right hip */}
        <mesh position={[0.34, -0.05, 0.1]} rotation-z={-0.12} castShadow>
          <boxGeometry args={[0.08, 0.14, 0.04]} />
          <meshStandardMaterial color="#b74438" roughness={0.65} />
        </mesh>
        <mesh position={[0.34, 0.02, 0.12]}>
          <boxGeometry args={[0.05, 0.04, 0.05]} />
          <meshStandardMaterial color="#dfb761" roughness={0.4} metalness={0.3} />
        </mesh>
      </group>

      {/* Vermilion Hachimaki headband + gold crest around head */}
      <group ref={headbandRef} position={[0, 0.82, 0]}>
        <mesh position={[0, 0.71, 0.02]} castShadow>
          <boxGeometry args={[1.04, 0.085, 0.88]} />
          <meshStandardMaterial color="#b74438" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.72, 0.47]} rotation-z={Math.PI / 4}>
          <octahedronGeometry args={[0.065, 0]} />
          <meshStandardMaterial color="#dfb761" emissive="#dfb761" emissiveIntensity={0.25} roughness={0.35} metalness={0.3} />
        </mesh>
      </group>

      {/* Japanese Sensu (folding fan) at left side */}
      <group position={[-0.44, 0.42, 0.14]} rotation={[0.25, 0.35, -0.35]}>
        <mesh position={[0, 0.1, 0]} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.025, 8, 1, false, -Math.PI * 0.35, Math.PI * 0.7]} />
          <meshStandardMaterial color="#f2eadb" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.12, 0.015]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.225, 0.225, 0.012, 8, 1, false, -Math.PI * 0.35, Math.PI * 0.7]} />
          <meshStandardMaterial color="#b74438" roughness={0.7} />
        </mesh>
      </group>
    </group>
  )
}

function MentorModel({
  nearby,
  waveActiveRef,
  reduced,
}: {
  nearby: boolean
  waveActiveRef: MutableRefObject<number>
  reduced: boolean
}) {
  const { scene } = useGLTF(MENTOR_MODEL_URL, false, false)

  const instance = useMemo(() => {
    const cloned = clone(scene)
    cloned.traverse((obj) => {
      if ('isMesh' in obj && obj.isMesh) {
        const mesh = obj as Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((mat) =>
            mat instanceof MeshStandardMaterial ? applyJapaneseMaterialTheme(mat) : mat,
          )
        } else if (mesh.material instanceof MeshStandardMaterial) {
          mesh.material = applyJapaneseMaterialTheme(mesh.material)
        }
      }
    })
    return cloned
  }, [scene])

  const bodyOffsetRef = useRef(0.3)
  const headRotRef = useRef({ x: 0, y: 0, z: 0 })
  const partsRef = useRef<RigParts | null>(null)
  useEffect(() => {
    const body = instance.getObjectByName('Body') ?? null
    const head = instance.getObjectByName('Head') ?? null
    const armL = instance.getObjectByName('ArmL') ?? null
    const armR = instance.getObjectByName('ArmR') ?? null
    partsRef.current = {
      body,
      head,
      armL,
      armR,
      bodyRestY: body ? body.position.y : 0.3,
    }
    return () => {
      partsRef.current = null
    }
  }, [instance])

  useFrame(({ clock }, delta) => {
    if (reduced || !partsRef.current) return

    const t = clock.elapsedTime
    const speaking = useCampusStore.getState().mentorSpeaking
    const { body, head, armL, armR, bodyRestY } = partsRef.current

    if (waveActiveRef.current > 0) {
      waveActiveRef.current = Math.max(0, waveActiveRef.current - delta)
    }
    const waving = waveActiveRef.current > 0

    // Subtle breathing on torso
    if (body) {
      body.position.y = bodyRestY + Math.sin(t * 2.1) * 0.012
      bodyOffsetRef.current = body.position.y
    }

    // Attentive head look & nod
    if (head) {
      const targetHeadY = speaking
        ? Math.sin(t * 2.4) * 0.07
        : nearby
          ? Math.sin(t * 1.4) * 0.06
          : Math.sin(t * 0.85) * 0.14
      const targetHeadX = speaking
        ? Math.sin(t * 5.0) * 0.06
        : waving
          ? Math.sin(t * 3.5) * 0.05
          : 0
      const targetHeadZ = Math.sin(t * 1.1) * 0.03
      const blend = Math.min(1, delta * 8)
      head.rotation.y += (targetHeadY - head.rotation.y) * blend
      head.rotation.x += (targetHeadX - head.rotation.x) * blend
      head.rotation.z += (targetHeadZ - head.rotation.z) * blend
      headRotRef.current.x = head.rotation.x
      headRotRef.current.y = head.rotation.y
      headRotRef.current.z = head.rotation.z
    }

    // Arm animations: friendly overhead wave when approached, expressive gestures when speaking
    const armSpeed = speaking ? 4.2 : 1.7
    const armAmp = speaking ? 0.22 : nearby ? 0.09 : 0.06
    const blend = Math.min(1, delta * 10)

    if (armL) {
      const targetX = Math.sin(t * armSpeed) * armAmp - (speaking ? 0.18 : 0)
      const targetZ = -0.06 - Math.sin(t * 1.3) * 0.03
      armL.rotation.x += (targetX - armL.rotation.x) * blend
      armL.rotation.z += (targetZ - armL.rotation.z) * blend
    }

    if (armR) {
      if (waving) {
        const waveZ = 2.25 + Math.sin(t * 9.5) * 0.28
        const waveX = -0.25
        armR.rotation.z += (waveZ - armR.rotation.z) * blend
        armR.rotation.x += (waveX - armR.rotation.x) * blend
      } else {
        const targetX = -Math.sin(t * armSpeed + 0.6) * armAmp - (speaking ? 0.18 : 0)
        const targetZ = 0.06 + Math.cos(t * 1.3) * 0.03
        armR.rotation.x += (targetX - armR.rotation.x) * blend
        armR.rotation.z += (targetZ - armR.rotation.z) * blend
      }
    }
  })

  return (
    <group dispose={null}>
      <primitive object={instance} />
      <JapaneseMentorAccents bodyOffsetRef={bodyOffsetRef} headRotRef={headRotRef} />
    </group>
  )
}

export function MentorNpc({ at, defaultYaw = 0.45, playerPosRef, reduced = false }: MentorNpcProps) {
  const rootRef = useRef<Group>(null)
  const ringRef = useRef<Group>(null)
  const currentYaw = useRef(defaultYaw)
  const nearbyRef = useRef(false)
  const waveActiveRef = useRef(0)
  const [nearby, setNearby] = useState(false)

  useEffect(() => {
    return () => {
      useCampusStore.getState().setMentorNearby(false)
    }
  }, [])

  useFrame(({ clock }, delta) => {
    let dist = Infinity
    if (rootRef.current) {
      let targetYaw = defaultYaw
      if (playerPosRef) {
        const [px, , pz] = playerPosRef.current
        const dx = px - at[0]
        const dz = pz - at[2]
        dist = Math.hypot(dx, dz)
        if (dist > 0.25 && dist < LOOK_DIST) {
          targetYaw = Math.atan2(dx, dz)
        }
      }
      const step = Math.min(1, delta * 5.5)
      currentYaw.current += shortestAngleDiff(currentYaw.current, targetYaw) * step
      rootRef.current.rotation.y = currentYaw.current
    }

    // Proximity greeting with hysteresis to avoid boundary flicker
    if (!nearbyRef.current && dist <= GREET_ENTER_DIST) {
      nearbyRef.current = true
      waveActiveRef.current = WAVE_DURATION
      setNearby(true)
      useCampusStore.getState().setMentorNearby(true)
    } else if (nearbyRef.current && dist > GREET_EXIT_DIST) {
      nearbyRef.current = false
      setNearby(false)
      useCampusStore.getState().setMentorNearby(false)
    }

    if (!reduced && ringRef.current) {
      ringRef.current.rotation.z = clock.elapsedTime * 0.5
    }
  })

  return (
    <group ref={rootRef} name="AI Mentor Astra" position={[...at]} rotation-y={defaultYaw}>
      {/* Japanese cedar dais mat & ground presence ring */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <cylinderGeometry args={[0.72, 0.78, 0.025, 8]} />
        <meshStandardMaterial color="#453736" roughness={0.9} />
      </mesh>
      <group ref={ringRef} position={[0, 0.026, 0]} rotation-x={-Math.PI / 2}>
        <mesh>
          <ringGeometry args={[0.56, 0.68, 32]} />
          <meshBasicMaterial color="#dfb761" transparent opacity={nearby ? 0.82 : 0.48} />
        </mesh>
      </group>

      <RenderBoundary fallback={<MentorFallbackMesh />}>
        <Suspense fallback={<MentorFallbackMesh />}>
          <MentorModel nearby={nearby} waveActiveRef={waveActiveRef} reduced={reduced} />
        </Suspense>
      </RenderBoundary>
    </group>
  )
}
