import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Object3D,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import { trees } from '../config/landscape'
import type { Point3 } from '../config/types'
import { terrainHeightAt } from './terrainProfile'

interface TreeInstance {
  position: Point3
  scale: Point3
  rotation: Point3
  color?: string
}

function hash(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function createBarkTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#5a4031'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 64; i++) {
      const x = (i * 19) % 256
      ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 22, 16, 0.38)' : 'rgba(116, 86, 65, 0.25)'
      ctx.fillRect(x, 0, 2 + (i % 3), 256)
    }
    for (let j = 0; j < 45; j++) {
      const y = (j * 29) % 256
      ctx.fillStyle = 'rgba(28, 18, 12, 0.24)'
      ctx.fillRect((j * 43) % 240, y, 10 + (j % 12), 2)
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.repeat.set(2, 3)
  tex.needsUpdate = true
  return tex
}

function createGroundShadowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62)
    grad.addColorStop(0, 'rgba(12, 20, 16, 0.44)')
    grad.addColorStop(0.55, 'rgba(12, 20, 16, 0.16)')
    grad.addColorStop(1, 'rgba(12, 20, 16, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  }
  const tex = new CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

/**
 * Creates an organically fluted, drooping evergreen bough tier geometry
 * instead of a smooth primitive cone.
 */
function createEvergreenBoughGeometry(): BufferGeometry {
  const geo = new ConeGeometry(1, 1, 14, 5)
  const pos = geo.attributes.position
  if (pos) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const r = Math.hypot(x, z)
      if (r > 0.001) {
        const angle = Math.atan2(z, x)
        // 7 asymmetric branch lobes + subtle droop toward outer tips
        const lobe = 1 + 0.24 * Math.sin(angle * 7 + y * 2.1) + 0.1 * Math.cos(angle * 3 - 0.6)
        const droop = r * r * 0.18
        pos.setXYZ(i, x * lobe, y - droop, z * lobe)
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  return geo
}

/**
 * Creates a sculpted, organically displaced foliage cluster for broadleaf and sakura canopies.
 */
function createFoliageClusterGeometry(): BufferGeometry {
  const geo = new IcosahedronGeometry(1, 2)
  const pos = geo.attributes.position
  if (pos) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const n =
        1 +
        0.14 * Math.sin(x * 3.7 + y * 2.3) +
        0.11 * Math.cos(z * 4.1 - x * 1.9) +
        0.07 * Math.sin(y * 5.2 + z * 3.1)
      pos.setXYZ(i, x * n, y * n * 0.78, z * n)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  return geo
}

/**
 * Creates a tapered trunk with root flare at the base.
 */
function createTaperedTrunkGeometry(): BufferGeometry {
  const geo = new CylinderGeometry(0.32, 0.78, 1, 9, 4)
  const pos = geo.attributes.position
  if (pos) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const angle = Math.atan2(z, x)
      // Subtle root flare near bottom (y < -0.25)
      const flare = y < -0.25 ? 1 + 0.26 * ((-0.25 - y) / 0.25) * Math.abs(Math.sin(angle * 2.5)) : 1
      pos.setXYZ(i, x * flare, y, z * flare)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  return geo
}

function applyInstances(mesh: InstancedMesh, instances: readonly TreeInstance[]) {
  const dummy = new Object3D()
  const color = new Color()
  instances.forEach((item, idx) => {
    dummy.position.set(...item.position)
    dummy.scale.set(...item.scale)
    dummy.rotation.set(...item.rotation)
    dummy.updateMatrix()
    mesh.setMatrixAt(idx, dummy.matrix)
    if (item.color) {
      color.set(item.color)
      mesh.setColorAt(idx, color)
    }
  })
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.computeBoundingSphere()
}

const EVERGREEN_SHADES = ['#214f3b', '#2a5f46', '#1c4433', '#316b4f', '#265842'] as const
const BROADLEAF_SHADES = ['#3a6d43', '#497d4f', '#2f5c39', '#548757', '#3f7348'] as const
const SAKURA_SHADES = ['#d996a8', '#e3aab9', '#ce869a', '#e8bcc8', '#d48fa2'] as const

const trunkInstances: TreeInstance[] = []
const branchInstances: TreeInstance[] = []
const evergreenInstances: TreeInstance[] = []
const broadleafInstances: TreeInstance[] = []
const sakuraInstances: TreeInstance[] = []
const shadowInstances: TreeInstance[] = []

trees.forEach(([x, z, height, kind], idx) => {
  const y = terrainHeightAt(x, z)
  const seed = hash(idx * 1.7 + x * 0.13 + z * 0.07)
  const yaw = seed * Math.PI * 2
  const leanX = (hash(idx + 3.1) - 0.5) * 0.06
  const leanZ = (hash(idx + 7.4) - 0.5) * 0.06

  // Ground ambient shadow under every tree
  shadowInstances.push({
    position: [x, y + 0.04, z],
    scale: [height * 0.72, 1, height * 0.72],
    rotation: [-Math.PI / 2, 0, yaw],
  })

  if (kind === 'sakura') {
    // Graceful sakura trunk + 3 spreading limbs + 5 sculpted blossom clusters
    const trunkH = height * 0.56
    trunkInstances.push({
      position: [x, y + trunkH * 0.5, z],
      scale: [height * 0.075, trunkH, height * 0.075],
      rotation: [leanX, yaw, leanZ],
    })
    for (let b = 0; b < 3; b++) {
      const ba = yaw + (b / 3) * Math.PI * 2 + 0.4
      const bx = x + Math.cos(ba) * height * 0.14
      const bz = z + Math.sin(ba) * height * 0.14
      branchInstances.push({
        position: [bx, y + trunkH * 0.92, bz],
        scale: [height * 0.036, height * 0.28, height * 0.036],
        rotation: [Math.sin(ba) * 0.55, ba, -Math.cos(ba) * 0.55],
      })
      sakuraInstances.push({
        position: [
          x + Math.cos(ba) * height * 0.24,
          y + height * (0.68 + (b % 2) * 0.08),
          z + Math.sin(ba) * height * 0.24,
        ],
        scale: [height * 0.26, height * 0.22, height * 0.25],
        rotation: [0.08 * b, ba, -0.06],
        color: SAKURA_SHADES[(idx + b) % SAKURA_SHADES.length]!,
      })
    }
    sakuraInstances.push({
      position: [x, y + height * 0.82, z],
      scale: [height * 0.34, height * 0.26, height * 0.32],
      rotation: [leanX, yaw + 0.5, leanZ],
      color: SAKURA_SHADES[idx % SAKURA_SHADES.length]!,
    })
  } else if (idx % 4 === 1) {
    // Complementary Lush Broadleaf Tree (25% of non-sakura trees)
    const trunkH = height * 0.52
    trunkInstances.push({
      position: [x, y + trunkH * 0.5, z],
      scale: [height * 0.085, trunkH, height * 0.085],
      rotation: [leanX, yaw, leanZ],
    })
    for (let b = 0; b < 4; b++) {
      const ba = yaw + (b / 4) * Math.PI * 2 + hash(idx + b) * 0.45
      const reach = height * (0.16 + hash(idx + b * 2) * 0.08)
      branchInstances.push({
        position: [x + Math.cos(ba) * reach * 0.6, y + trunkH * 0.92, z + Math.sin(ba) * reach * 0.6],
        scale: [height * 0.04, height * 0.28, height * 0.04],
        rotation: [Math.sin(ba) * 0.52, ba, -Math.cos(ba) * 0.52],
      })
      broadleafInstances.push({
        position: [
          x + Math.cos(ba) * reach,
          y + height * (0.64 + (b % 2) * 0.1),
          z + Math.sin(ba) * reach,
        ],
        scale: [height * 0.26, height * 0.23, height * 0.24],
        rotation: [0.1, ba, -0.08],
        color: BROADLEAF_SHADES[(idx + b) % BROADLEAF_SHADES.length]!,
      })
    }
    broadleafInstances.push({
      position: [x, y + height * 0.82, z],
      scale: [height * 0.32, height * 0.28, height * 0.3],
      rotation: [leanX, yaw, leanZ],
      color: BROADLEAF_SHADES[idx % BROADLEAF_SHADES.length]!,
    })
  } else {
    // Christmas-tree-inspired Layered Evergreen Tree (5 organic bough tiers)
    const trunkH = height * 0.84
    trunkInstances.push({
      position: [x, y + trunkH * 0.5, z],
      scale: [height * 0.075, trunkH, height * 0.075],
      rotation: [leanX, yaw, leanZ],
    })
    const tiers = 5
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1) // 0 at bottom -> 1 at top
      const tierY = y + height * (0.31 + frac * 0.56)
      const radiusScale = height * (0.36 * (1 - frac * 0.66) + (hash(idx * 5 + t) - 0.5) * 0.04)
      const tierHeight = height * (0.29 - frac * 0.06)
      const tierYaw = yaw + t * 0.85 + hash(idx + t) * 0.4
      const offsetX = Math.cos(tierYaw) * height * 0.018
      const offsetZ = Math.sin(tierYaw) * height * 0.018
      evergreenInstances.push({
        position: [x + offsetX, tierY, z + offsetZ],
        scale: [radiusScale, tierHeight, radiusScale * (0.92 + hash(t + idx) * 0.16)],
        rotation: [leanX + (hash(t * 3 + idx) - 0.5) * 0.05, tierYaw, leanZ],
        color: EVERGREEN_SHADES[(idx + t) % EVERGREEN_SHADES.length]!,
      })
    }
  }
})

export function CampusTrees() {
  const trunkGeo = useMemo(() => createTaperedTrunkGeometry(), [])
  const branchGeo = useMemo(() => new CylinderGeometry(0.28, 0.58, 1, 7), [])
  const boughGeo = useMemo(() => createEvergreenBoughGeometry(), [])
  const clusterGeo = useMemo(() => createFoliageClusterGeometry(), [])
  const barkTex = useMemo(() => createBarkTexture(), [])
  const shadowTex = useMemo(() => createGroundShadowTexture(), [])

  const trunkRef = useRef<InstancedMesh>(null)
  const branchRef = useRef<InstancedMesh>(null)
  const evergreenRef = useRef<InstancedMesh>(null)
  const broadleafRef = useRef<InstancedMesh>(null)
  const sakuraRef = useRef<InstancedMesh>(null)
  const shadowRef = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (trunkRef.current) applyInstances(trunkRef.current, trunkInstances)
    if (branchRef.current) applyInstances(branchRef.current, branchInstances)
    if (evergreenRef.current) applyInstances(evergreenRef.current, evergreenInstances)
    if (broadleafRef.current) applyInstances(broadleafRef.current, broadleafInstances)
    if (sakuraRef.current) applyInstances(sakuraRef.current, sakuraInstances)
    if (shadowRef.current) applyInstances(shadowRef.current, shadowInstances)
  }, [])

  useEffect(() => () => {
    trunkGeo.dispose()
    branchGeo.dispose()
    boughGeo.dispose()
    clusterGeo.dispose()
    barkTex.dispose()
    shadowTex.dispose()
  }, [trunkGeo, branchGeo, boughGeo, clusterGeo, barkTex, shadowTex])

  return (
    <group name="Campus trees">
      <instancedMesh ref={shadowRef} args={[undefined, undefined, shadowInstances.length]} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.8} />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[trunkGeo, undefined, trunkInstances.length]} castShadow receiveShadow>
        <meshStandardMaterial map={barkTex} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={branchRef} args={[branchGeo, undefined, branchInstances.length]} castShadow receiveShadow>
        <meshStandardMaterial map={barkTex} roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={evergreenRef} args={[boughGeo, undefined, evergreenInstances.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.78} metalness={0.04} />
      </instancedMesh>
      <instancedMesh ref={broadleafRef} args={[clusterGeo, undefined, broadleafInstances.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.76} metalness={0.03} />
      </instancedMesh>
      <instancedMesh ref={sakuraRef} args={[clusterGeo, undefined, sakuraInstances.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.74} metalness={0.02} />
      </instancedMesh>
    </group>
  )
}
