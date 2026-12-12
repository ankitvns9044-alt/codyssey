import { ArrowRight, BadgeCheck, LockKeyhole, UserRoundCheck, Zap } from 'lucide-react'
import { CardDeal } from './ui/card-deal'
import './research-journey.css'

const research = [
  {
    title: 'Active beats passive',
    stat: '21.8% vs 33.8%',
    caption: 'Failure rate: active learning vs traditional lecturing',
    body: 'Across 225 STEM studies, learning by doing cut failure rates. In CODYSSEY, every concept is something you do.',
    icon: Zap,
    bars: [{ label: 'Active learning', value: 21.8, display: '21.8%' }, { label: 'Lecturing', value: 33.8, display: '33.8%' }],
    sources: [{ label: 'Freeman et al., PNAS, 2014', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4060654/' }],
  },
  {
    title: 'The AI crutch',
    stat: '−17%',
    caption: 'Exam score after practising with unrestricted GPT-4',
    body: 'In a field study of nearly 1,000 students, a tutor with guardrails avoided the drop. We give hints, never answers.',
    icon: LockKeyhole,
    bars: [{ label: 'Never had GPT-4', value: 100, display: '100' }, { label: 'Unrestricted', value: 83, display: '83' }],
    note: 'Relative exam score, control = 100',
    sources: [{ label: 'Bastani et al., PNAS, 2025', href: 'https://doi.org/10.1073/pnas.2422633122' }],
  },
  {
    title: 'Learning by teaching',
    stat: 'The protégé effect',
    caption: 'Students put more effort into learning when they teach a virtual agent.',
    body: 'That is the Reverse Classroom: you teach an AI student that makes mistakes, and you catch them.',
    icon: UserRoundCheck,
    featured: true,
    sources: [{ label: 'Chase et al., J. Sci. Educ. Technol., 2009', href: 'https://doi.org/10.1007/s10956-009-9180-4' }],
  },
  {
    title: 'Performance isn’t learning',
    stat: '61% vs 40%',
    caption: 'Recalled after one week: repeated testing vs study only',
    body: 'The APA warns AI can lift immediate performance without building knowledge. We check mastery on a fresh problem.',
    icon: BadgeCheck,
    bars: [{ label: 'Repeated testing', value: 61, display: '61%' }, { label: 'Study only', value: 40, display: '40%' }],
    sources: [
      { label: 'APA, 2026', href: 'https://www.apa.org/news/press/releases/2026/09/education-technology-engagement' },
      { label: 'Roediger & Karpicke, 2006', href: 'https://journals.sagepub.com/doi/full/10.1111/j.1467-9280.2006.01693.x' },
    ],
  },
]

export function ResearchJourney() {
  return (
    <CardDeal heading={
      <header className="research-header">
        <p>Why CODYSSEY exists</p>
        <h2 id="research-title" className="font-display">Built on what the research says about how students really learn.</h2>
      </header>
    }>
      {research.map(({ title, stat, caption, body, icon: Icon, bars, note, featured, sources }, index) => (
        <div key={title} data-deal-slot className="research-slot">
          <article className="research-card" data-featured={featured || undefined}>
            <div className="research-card-top">
              <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <Icon aria-hidden="true" size={19} />
            </div>
            <h3 className="font-display">{title}</h3>
            <div className="research-stat font-display">{stat}</div>
            <p className="research-caption">{caption}</p>
            {bars && (
              <div className="research-bars">
                {bars.map((bar) => (
                  <div className="research-bar" key={bar.label}>
                    <span>{bar.label}</span>
                    <span className="research-bar-track" aria-hidden="true">
                      <span style={{ width: `${bar.value}%` }} />
                    </span>
                    <strong>{bar.display}</strong>
                  </div>
                ))}
                {note && <p className="research-note">{note}</p>}
              </div>
            )}
            {featured && (
              <div className="research-flow">
                <span>You teach</span><ArrowRight aria-hidden="true" size={13} />
                <span>AI student errs</span><ArrowRight aria-hidden="true" size={13} />
                <span>You fix it</span>
              </div>
            )}
            <p className="research-body">{body}</p>
            <ul className="research-sources" aria-label="Sources">
              {sources.map((source) => <li key={source.href}><a href={source.href}>{source.label}</a></li>)}
            </ul>
          </article>
        </div>
      ))}
    </CardDeal>
  )
}
