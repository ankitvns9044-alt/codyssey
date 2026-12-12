import { Billboard } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Point3 } from '../config/types'
import { Block, Disc, blockout } from './forms'

export function WayfindingLabel({ at, name, width = 7.2 }: {
  at: Point3; name: string; accent?: string; width?: number
}) {
  const texture = useMemo(() => {
    const image = document.createElement('canvas')
    image.width = 512
    image.height = 112
    const context = image.getContext('2d')
    if (context) {
      context.clearRect(0, 0, 512, 112)
      context.font = '600 34px Segoe UI, system-ui, sans-serif'
      const textWidth = Math.min(390, context.measureText(name).width)
      const pillW = Math.max(190, Math.min(488, textWidth + 72))
      const pillH = 68
      const x = (512 - pillW) / 2
      const y = (112 - pillH) / 2

      // Soft drop shadow
      context.fillStyle = 'rgba(0, 0, 0, 0.28)'
      context.beginPath()
      context.roundRect(x, y + 3, pillW, pillH, 34)
      context.fill()

      // Minimal translucent pill body with subtle hairline border
      context.fillStyle = 'rgba(15, 23, 24, 0.78)'
      context.strokeStyle = 'rgba(255, 255, 255, 0.18)'
      context.lineWidth = 1.5
      context.beginPath()
      context.roundRect(x, y, pillW, pillH, 34)
      context.fill()
      context.stroke()

      // Crisp neutral label text
      context.fillStyle = '#f4efe4'
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.fillText(name, 256, 57, pillW - 48)
    }
    const tex = new CanvasTexture(image)
    tex.colorSpace = SRGBColorSpace
    tex.needsUpdate = true
    return tex
  }, [name])

  useEffect(() => () => {
    texture.dispose()
  }, [texture])

  return (
    <Billboard position={[...at]}>
      <mesh renderOrder={1}>
        <planeGeometry args={[width, width * 112 / 512]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </Billboard>
  )
}

export function Lantern({ at }: { at: Point3 }) {
  return (
    <group position={[...at]}>
      <Block size={[0.32, 1.42, 0.32]} at={[0, 0.71, 0]} color={blockout.darkTimber} />
      {/* Glowing warm lantern housing */}
      <mesh position={[0, 1.63, 0]}>
        <boxGeometry args={[0.58, 0.49, 0.58]} />
        <meshStandardMaterial
          color="#ffe19c"
          emissive="#f59e0b"
          emissiveIntensity={1.35}
          roughness={0.3}
        />
      </mesh>
      {/* Real warm point light for nearby surfaces & player */}
      <pointLight position={[0, 1.63, 0]} color="#ffbe5c" intensity={3.2} distance={8.5} decay={2} />
      <Block size={[0.76, 0.21, 0.76]} at={[0, 1.98, 0]} color={blockout.roofEdge} />
    </group>
  )
}

function createSignFaceTexture(
  text: string,
  bgColor: string,
  textColor: string,
  borderColor: string,
  width: number,
  height: number,
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = borderColor
    ctx.lineWidth = 6
    ctx.strokeRect(5, 5, width - 10, height - 10)
    ctx.fillStyle = textColor
    ctx.font = `700 ${Math.round(height * 0.42)}px Segoe UI, system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, width / 2, height / 2 + 1, width - 28)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

export function Signpost({
  at,
  accent,
  rotationY = 0,
  label = 'District',
  subLabel = 'Plaza',
}: {
  at: Point3
  accent: string
  rotationY?: number
  label?: string
  subLabel?: string
}) {
  const topFront = useMemo(
    () => createSignFaceTexture(`${label} →`, accent, '#172220', '#2b2322', 360, 104),
    [label, accent],
  )
  const topBack = useMemo(
    () => createSignFaceTexture(`← ${label}`, accent, '#172220', '#2b2322', 360, 104),
    [label, accent],
  )
  const subFront = useMemo(
    () => createSignFaceTexture(`← ${subLabel}`, blockout.stone, '#241d1b', '#6c4d3e', 280, 84),
    [subLabel],
  )
  const subBack = useMemo(
    () => createSignFaceTexture(`${subLabel} →`, blockout.stone, '#241d1b', '#6c4d3e', 280, 84),
    [subLabel],
  )

  useEffect(() => () => {
    topFront.dispose()
    topBack.dispose()
    subFront.dispose()
    subBack.dispose()
  }, [topFront, topBack, subFront, subBack])

  return (
    <group position={[...at]} rotation-y={rotationY}>
      <Block size={[0.19, 2.25, 0.19]} at={[0, 1.125, 0]} color={blockout.darkTimber} />
      {/* Top directional district plank */}
      <Block size={[1.46, 0.42, 0.23]} at={[0.4, 1.96, 0]} color={accent} />
      <mesh position={[0.4, 1.96, 0.118]}>
        <planeGeometry args={[1.42, 0.38]} />
        <meshBasicMaterial map={topFront} toneMapped={false} />
      </mesh>
      <mesh position={[0.4, 1.96, -0.118]} rotation-y={Math.PI}>
        <planeGeometry args={[1.42, 0.38]} />
        <meshBasicMaterial map={topBack} toneMapped={false} />
      </mesh>
      {/* Lower secondary wayfinding plank */}
      <Block size={[0.94, 0.28, 0.21]} at={[-0.28, 1.48, 0]} color={blockout.stone} />
      <mesh position={[-0.28, 1.48, 0.108]}>
        <planeGeometry args={[0.9, 0.24]} />
        <meshBasicMaterial map={subFront} toneMapped={false} />
      </mesh>
      <mesh position={[-0.28, 1.48, -0.108]} rotation-y={Math.PI}>
        <planeGeometry args={[0.9, 0.24]} />
        <meshBasicMaterial map={subBack} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function PersonMarker({ at, accent }: { at: Point3; accent: string }) {
  return (
    <group position={[...at]}>
      <Disc at={[0, 0.06, 0]} radius={0.7} thickness={0.12} color={blockout.stoneEdge} sides={16} />
      <mesh position-y={0.95} castShadow>
        <capsuleGeometry args={[0.31, 0.81, 3, 8]} />
        <meshStandardMaterial color={accent} roughness={0.8} />
      </mesh>
    </group>
  )
}
