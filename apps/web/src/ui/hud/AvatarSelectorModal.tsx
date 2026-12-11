import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Check, Sparkles } from 'lucide-react'
import { RenderBoundary } from '../../app/RenderBoundary'
import { AVATAR_OPTIONS, type AvatarId } from '../../world/player/avatarCatalog'
import { VoxelAvatarModel } from '../../world/player/VoxelAvatar'

function AvatarPreviewCanvas({ avatarId, reducedMotion }: { avatarId: AvatarId; reducedMotion: boolean }) {
  return (
    <RenderBoundary fallback={<div className="avatar-preview-fallback">3D preview unavailable</div>}>
      <Canvas
        aria-hidden="true"
        dpr={[1, 2]}
        camera={{ position: [0, 1.15, 2.75], fov: 36 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={1.15} />
        <directionalLight position={[2.5, 4, 3]} intensity={1.6} />
        <directionalLight position={[-2.5, 2, -2]} intensity={0.65} />
        <Suspense fallback={null}>
          <group position={[0, -0.88, 0]}>
            <VoxelAvatarModel avatarId={avatarId} reduced={reducedMotion} spin targetHeight={1.75} />
          </group>
        </Suspense>
      </Canvas>
    </RenderBoundary>
  )
}

export function AvatarSelectorModal({
  initialAvatar,
  reducedMotion,
  onConfirm,
  onCancel,
}: {
  initialAvatar: AvatarId
  reducedMotion: boolean
  onConfirm: (avatarId: AvatarId) => void
  onCancel?: () => void
}) {
  const [draft, setDraft] = useState<AvatarId>(initialAvatar)

  useEffect(() => {
    setDraft(initialAvatar)
  }, [initialAvatar])

  useEffect(() => {
    if (!onCancel) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCancel])

  return (
    <div
      className="avatar-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-selector-title"
    >
      <div className="avatar-modal-card">
        <div className="avatar-modal-header">
          <div>
            <p className="avatar-modal-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              Knowledge Campus · Virtual World
            </p>
            <h2 id="avatar-selector-title">Choose Your Avatar</h2>
            <p className="avatar-modal-subtitle">
              Pick who you want to explore the 3D campus as. You can switch avatars anytime from the top bar.
            </p>
          </div>
        </div>

        <div className="avatar-grid" role="radiogroup" aria-label="Available avatars">
          {AVATAR_OPTIONS.map((option) => {
            const selected = draft === option.id
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`avatar-option-card${selected ? ' is-selected' : ''}`}
                style={{ '--avatar-accent': option.accent } as React.CSSProperties}
                onClick={() => setDraft(option.id)}
              >
                <div className="avatar-preview-box">
                  <AvatarPreviewCanvas avatarId={option.id} reducedMotion={reducedMotion} />
                  {selected && (
                    <span className="avatar-selected-badge">
                      <Check size={14} aria-hidden="true" /> Selected
                    </span>
                  )}
                </div>
                <div className="avatar-option-meta">
                  <div className="avatar-option-title-row">
                    <strong>{option.name}</strong>
                    <span className="avatar-role-pill">{option.role}</span>
                  </div>
                  <p>{option.description}</p>
                </div>
              </button>
            )
          })}
        </div>

        <div className="avatar-modal-actions">
          {onCancel && (
            <button type="button" className="avatar-secondary-btn" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="button" className="avatar-primary-btn" onClick={() => onConfirm(draft)}>
            Enter Virtual World as {AVATAR_OPTIONS.find((o) => o.id === draft)?.name ?? 'Avatar'}
          </button>
        </div>
      </div>
    </div>
  )
}
