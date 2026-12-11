import { Zap } from 'lucide-react'

interface BrainWarmupWidgetProps {
  onNavigate: (route: string) => void
}

const ACTIVITIES = [
  {
    id: 'campus',
    title: '3D Virtual Campus',
    sub: 'Explore districts & mentors',
    btnText: 'Enter',
    primary: true,
    route: '/campus',
  },
  {
    id: 'classroom',
    title: 'Reverse Classroom',
    sub: 'Teach & review concepts',
    btnText: 'Start',
    primary: false,
    route: '/classroom',
  },
  {
    id: 'ai-classroom',
    title: 'Course',
    sub: 'Visual mental models',
    btnText: 'Open',
    primary: false,
    route: '/classroom',
  },
] as const

export function BrainWarmupWidget({ onNavigate }: BrainWarmupWidgetProps) {
  return (
    <div className="ph-widget-card">
      <div className="ph-widget-header">
        <div className="ph-widget-icon">
          <Zap size={14} />
        </div>
        <span className="ph-widget-title">Quick launch</span>
      </div>

      <div className="ph-warmup-body">
        {ACTIVITIES.map((item) => (
          <div key={item.id} className="ph-warmup-row">
            <div className="ph-warmup-info">
              <div className="ph-warmup-title">{item.title}</div>
              <div className="ph-warmup-sub">{item.sub}</div>
            </div>
            <button
              type="button"
              className={item.primary ? 'ph-btn-purple' : 'ph-btn-dark'}
              onClick={() => onNavigate(item.route)}
            >
              {item.btnText}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
