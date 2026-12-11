import { create } from 'zustand'
import { env } from '../config/env'
import type { GraphicsPreset } from '../world/config/graphics'
import type { CameraTarget } from '../world/interactions/cameraTargets'
import type { Point3 } from '../world/config/types'
import type { ObjectiveId, SceneId } from '../world/interactions/districtScenes'
import { readSavedAvatar, saveAvatar, type AvatarId } from '../world/player/avatarCatalog'

interface CampusState {
  cameraTarget: CameraTarget
  graphicsPreset: GraphicsPreset
  mapPlayer: { position: Point3; scene: SceneId } | null
  objective: ObjectiveId | undefined
  mentorSpeaking: boolean
  selectedAvatar: AvatarId
  avatarPickerOpen: boolean
  setCameraTarget: (target: CameraTarget) => void
  setGraphicsPreset: (preset: GraphicsPreset) => void
  setSelectedAvatar: (avatar: AvatarId) => void
  setAvatarPickerOpen: (open: boolean) => void
}

const initialAvatar = readSavedAvatar()

export const useCampusStore = create<CampusState>((set) => ({
  cameraTarget: 'spawn',
  mapPlayer: null,
  objective: undefined,
  graphicsPreset: env.defaultGraphics,
  mentorSpeaking: false,
  selectedAvatar: initialAvatar ?? 'pip',
  avatarPickerOpen: true,
  setCameraTarget: (cameraTarget) => set({ cameraTarget }),
  setGraphicsPreset: (graphicsPreset) => set({ graphicsPreset }),
  setSelectedAvatar: (selectedAvatar) => {
    saveAvatar(selectedAvatar)
    set({ selectedAvatar })
  },
  setAvatarPickerOpen: (avatarPickerOpen) => set({ avatarPickerOpen }),
}))
