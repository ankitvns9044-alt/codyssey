export type AvatarId = 'pip' | 'patch'

export interface AvatarOption {
  id: AvatarId
  name: string
  role: string
  description: string
  modelPath: string
  accent: string
}

const PIP_AVATAR: AvatarOption = {
  id: 'pip',
  name: 'Pip',
  role: 'Voxel Explorer',
  description: 'Equipped with studio headphones, pleated skirt, code emblem hoodie, and explorer backpack.',
  modelPath: 'avatars/pip_female_voxel_avatar.glb',
  accent: '#e07a9a',
}

const PATCH_AVATAR: AvatarOption = {
  id: 'patch',
  name: 'Patch',
  role: 'Voxel Builder',
  description: 'Equipped with studio headphones, patch-adorned hoodie, utility belt, and builder backpack.',
  modelPath: 'avatars/patch_voxel_avatar.glb',
  accent: '#358a89',
}

export const AVATAR_OPTIONS: readonly AvatarOption[] = [PIP_AVATAR, PATCH_AVATAR] as const

const STORAGE_KEY = 'codyssey.avatar.v1'

export function getAvatarOption(id: AvatarId): AvatarOption {
  return id === 'patch' ? PATCH_AVATAR : PIP_AVATAR
}

export function getAvatarModelUrl(id: AvatarId): string {
  return `${import.meta.env.BASE_URL}${getAvatarOption(id).modelPath}`
}

export function readSavedAvatar(): AvatarId | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw === 'pip' || raw === 'patch' ? raw : null
  } catch {
    return null
  }
}

export function saveAvatar(id: AvatarId): void {
  try {
    localStorage.setItem(STORAGE_KEY, id)
  } catch {
    /* Browser storage is optional. */
  }
}
