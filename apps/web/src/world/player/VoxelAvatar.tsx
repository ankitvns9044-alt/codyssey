import { forwardRef, Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, Mesh, Vector3 } from 'three'
import type { Group, Object3D } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { RenderBoundary } from '../../app/RenderBoundary'
import type { Point3 } from '../config/types'
import { Avatar } from './Avatar'
import { AVATAR_OPTIONS, getAvatarModelUrl, getAvatarOption, type AvatarId } from './avatarCatalog'

const TARGET_HEIGHT = 1.8

export function VoxelAvatarModel({
  avatarId,
  moving,
  reduced = false,
  spin = false,
  targetHeight = TARGET_HEIGHT,
}: {
  avatarId: AvatarId
  moving?: { current: boolean } | undefined
  reduced?: boolean | undefined
  spin?: boolean
  targetHeight?: number
}) {
  const url = getAvatarModelUrl(avatarId)
  const { scene } = useGLTF(url, false, false)

  const { instance, scale, offsetY, offsetX, offsetZ, limbs } = useMemo(() => {
    const cloned = clone(scene)
    cloned.updateMatrixWorld(true)

    const box = new Box3().setFromObject(cloned)
    const size = new Vector3()
    const center = new Vector3()
    box.getSize(size)
    box.getCenter(center)

    const safeHeight = size.y > 0.001 ? size.y : 1
    const computedScale = targetHeight / safeHeight

    cloned.traverse((node) => {
      if (node instanceof Mesh) {
        node.castShadow = true
        node.receiveShadow = true
      }
    })

    const findLimb = (names: string[]): Object3D | undefined => {
      for (const name of names) {
        const obj = cloned.getObjectByName(name)
        if (obj) return obj
      }
      return undefined
    }

    return {
      instance: cloned,
      scale: computedScale,
      offsetY: -box.min.y * computedScale,
      offsetX: -center.x * computedScale,
      offsetZ: -center.z * computedScale,
      limbs: {
        leftHip: findLimb(['L_Hip', 'LeftHip', 'L_Thigh']),
        rightHip: findLimb(['R_Hip', 'RightHip', 'R_Thigh']),
        leftShoulder: findLimb(['L_Shoulder', 'LeftShoulder', 'L_UpperArm']),
        rightShoulder: findLimb(['R_Shoulder', 'RightShoulder', 'R_UpperArm']),
      },
    }
  }, [scene, targetHeight])

  const bobRef = useRef<Group>(null)
  const phase = useRef(0)

  useEffect(() => {
    phase.current = 0
    if (limbs.leftHip) limbs.leftHip.rotation.x = 0
    if (limbs.rightHip) limbs.rightHip.rotation.x = 0
    if (limbs.leftShoulder) limbs.leftShoulder.rotation.x = 0
    if (limbs.rightShoulder) limbs.rightShoulder.rotation.x = 0
  }, [limbs])

  useFrame(({ clock }, delta) => {
    if (spin && bobRef.current && !reduced) {
      bobRef.current.rotation.y += delta * 0.85
    }

    const active = Boolean(moving?.current && !reduced)
    const swing = active ? 0.48 * Math.sin(clock.elapsedTime * 11) : 0
    const bounce = active ? Math.abs(Math.sin(clock.elapsedTime * 11)) * 0.04 : 0

    if (swing === phase.current) return
    phase.current = swing

    if (bobRef.current && !spin) {
      bobRef.current.position.y = bounce
    }
    if (limbs.leftHip) limbs.leftHip.rotation.x = swing
    if (limbs.rightHip) limbs.rightHip.rotation.x = -swing
    if (limbs.leftShoulder) limbs.leftShoulder.rotation.x = -swing * 0.8
    if (limbs.rightShoulder) limbs.rightShoulder.rotation.x = swing * 0.8
  })

  return (
    <group ref={bobRef}>
      <group position={[offsetX, offsetY, offsetZ]} scale={scale}>
        <primitive object={instance} />
      </group>
    </group>
  )
}

export const VoxelAvatar = forwardRef<
  Group,
  {
    avatarId: AvatarId
    at: Point3
    yaw?: number
    moving?: { current: boolean } | undefined
    reduced?: boolean | undefined
  }
>(function VoxelAvatar({ avatarId, at, yaw = 0, moving, reduced }, ref) {
  const accent = getAvatarOption(avatarId).accent
  const fallback = (
    <Avatar
      at={[0, 0, 0]}
      color={accent}
      {...(moving ? { moving } : {})}
      {...(reduced !== undefined ? { reduced } : {})}
    />
  )

  return (
    <group ref={ref} position={[...at]} rotation-y={yaw}>
      <RenderBoundary key={avatarId} fallback={fallback}>
        <Suspense fallback={fallback}>
          <VoxelAvatarModel avatarId={avatarId} moving={moving} reduced={reduced} />
        </Suspense>
      </RenderBoundary>
    </group>
  )
})

for (const option of AVATAR_OPTIONS) {
  useGLTF.preload(getAvatarModelUrl(option.id))
}
