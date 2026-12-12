import { create } from 'zustand'
import { env } from '../config/env'
import type { GraphicsPreset } from '../world/config/graphics'
import type { CameraTarget } from '../world/interactions/cameraTargets'
import type { DistrictId, Point3 } from '../world/config/types'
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
  mentorNearby: boolean
  soraSpeech: { text: string; speaking: boolean; active: boolean; studentIndex: number }
  boardText: Partial<Record<DistrictId, string>>
  boardEditorOpen: boolean
  setCameraTarget: (target: CameraTarget) => void
  setGraphicsPreset: (preset: GraphicsPreset) => void
  setSelectedAvatar: (avatar: AvatarId) => void
  setAvatarPickerOpen: (open: boolean) => void
  setMentorNearby: (nearby: boolean) => void
  setSoraSpeech: (text: string, speaking?: boolean, active?: boolean) => void
  setReverseClassActive: (active: boolean, studentIndex?: number) => void
  advanceReverseStudent: () => void
  setBoardText: (room: DistrictId, text: string) => void
  setBoardEditorOpen: (open: boolean) => void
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
  mentorNearby: false,
  soraSpeech: {
    text: 'Wait... if a list has 4 items, why does items[4] crash?',
    speaking: false,
    active: false,
    studentIndex: 0,
  },
  boardText: {},
  boardEditorOpen: false,
  setCameraTarget: (cameraTarget) => set({ cameraTarget }),
  setGraphicsPreset: (graphicsPreset) => set({ graphicsPreset }),
  setSelectedAvatar: (selectedAvatar) => {
    saveAvatar(selectedAvatar)
    set({ selectedAvatar })
  },
  setAvatarPickerOpen: (avatarPickerOpen) => set({ avatarPickerOpen }),
  setMentorNearby: (mentorNearby) => set({ mentorNearby }),
  setSoraSpeech: (text, speaking = false, active) =>
    set((state) => ({
      soraSpeech: {
        ...state.soraSpeech,
        text,
        speaking,
        active: active ?? state.soraSpeech.active,
      },
    })),
  setReverseClassActive: (active, studentIndex) =>
    set((state) => ({
      soraSpeech: {
        ...state.soraSpeech,
        active,
        studentIndex: studentIndex ?? state.soraSpeech.studentIndex,
      },
    })),
  advanceReverseStudent: () =>
    set((state) => ({
      soraSpeech: {
        ...state.soraSpeech,
        studentIndex: (state.soraSpeech.studentIndex + 1) % 4,
      },
    })),
  setBoardText: (room, text) =>
    set((state) => ({ boardText: { ...state.boardText, [room]: text } })),
  setBoardEditorOpen: (boardEditorOpen) => set({ boardEditorOpen }),
}))
