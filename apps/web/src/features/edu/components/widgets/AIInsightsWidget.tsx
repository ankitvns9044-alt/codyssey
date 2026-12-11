import { Sparkles } from 'lucide-react'

interface AIInsightsWidgetProps {
  weakness: string
  strengths: string
  recommendedTask: string
  dailyGoalPct: number
  onPractice: () => void
}

export function AIInsightsWidget({
  weakness,
  strengths,
  recommendedTask,
  dailyGoalPct,
  onPractice,
}: AIInsightsWidgetProps) {
  return (
    <div className="ph-widget-card">
      <div className="ph-widget-header">
        <div className="ph-widget-icon">
          <Sparkles size={14} />
        </div>
        <span className="ph-widget-title">AI insights</span>
        <span className="ph-widget-pill">Live</span>
      </div>

      <div className="ph-ai-body">
        <div className="ph-ai-stat-row">
          <span className="ph-ai-label">Focus:</span>
          <span className="ph-ai-val">{weakness}</span>
        </div>

        <div className="ph-ai-stat-row">
          <span className="ph-ai-label">Strong:</span>
          <span className="ph-ai-val">{strengths}</span>
        </div>

        <div className="ph-ai-dotted-box">{recommendedTask}</div>

        <div className="ph-ai-goal">
          <div className="ph-goal-label-row">
            <span>Level goal</span>
            <span className="ph-goal-pct">{dailyGoalPct}%</span>
          </div>
          <div className="ph-goal-track">
            <div className="ph-goal-fill" style={{ width: `${dailyGoalPct}%` }} />
          </div>
        </div>

        <button type="button" className="ph-practice-btn" onClick={onPractice}>
          Practice now
        </button>
      </div>
    </div>
  )
}
