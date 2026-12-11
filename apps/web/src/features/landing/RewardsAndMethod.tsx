import { Sparkles, Trophy } from 'lucide-react'
import { Reveal, SpotlightCard } from './SmoothMotion'

export function RewardsAndMethod() {
  const methodSteps = [
    {
      num: '01',
      title: 'Learn',
      desc: 'Build visual mental models in the AI Classroom with pointers, memory frames, and live mentor walkthroughs.',
    },
    {
      num: '02',
      title: 'Practice',
      desc: 'Write, test, and debug real code in Virtual Labs with Socratic AI guidance and live runtime checks.',
    },
    {
      num: '03',
      title: 'Teach',
      desc: 'Flip the roles in Reverse Classroom—spot buggy code, explain the root cause to an AI student, and verify mastery.',
    },
    {
      num: '04',
      title: 'Compete',
      desc: 'Enter the Competition Arcade for live coding battles, timed debugging sprints, and cohort XP leaderboards.',
    },
  ]

  return (
    <>
      {/* 8. XP & Top Performers Band (Soft Butter Yellow full-bleed band) */}
      <section className="bg-[var(--butter-yellow)] py-16 px-4 sm:px-6 border-y border-[#30251d]/12">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-7">
          <Reveal>
            <SpotlightCard className="nb-card h-full rounded-3xl bg-white p-7 sm:p-9">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#111] bg-[#ffc96d]">
                <Sparkles className="h-6 w-6 text-[#111]" />
              </div>
              <p className="mt-5 text-[11px] font-black uppercase tracking-[0.16em] text-[#684d30]">
                LEARN · PROGRESS · REDEEM
              </p>
              <h2 className="font-display mt-2.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#111]">
                Earn XP as you learn. Redeem it for rewards.
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#111]/70">
                Make progress through lessons, practice and program activities. Your learning earns XP you can redeem for rewards.
              </p>
            </SpotlightCard>
          </Reveal>

          <Reveal delay={0.08}>
            <SpotlightCard
              spotlightColor="rgba(255, 201, 109, 0.2)"
              className="nb-card h-full rounded-3xl bg-[#1b1444] p-7 sm:p-9 text-white"
            >
              <div className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full border-2 border-dashed border-white/15" />
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#ffc96d] bg-[#ffc96d] text-[#111]">
                <Trophy className="h-6 w-6" />
              </div>
              <p className="mt-5 text-[11px] font-black uppercase tracking-[0.16em] text-[#ffc96d]">
                A LITTLE EXTRA TO AIM FOR
              </p>
              <h2 className="font-display mt-2.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Finish among the top 3 performers. Win exciting rewards.
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-white/75">
                Earn XP across the AI Classroom, Virtual Labs, Reverse Classroom, and Code Battles. Top performers climb the live leaderboard and unlock milestone rewards.
              </p>
            </SpotlightCard>
          </Reveal>
        </div>
      </section>

      {/* 9. The Way You Learn (bg-[var(--bg-peach)]) */}
      <section className="bg-[var(--bg-peach)] py-20 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <Reveal className="lg:col-span-5">
            <p className="text-xs font-black uppercase tracking-[0.17em] text-[#ff5a5f]">
              THE WAY YOU LEARN
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              Learn, practice, teach, and compete.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#111]/70">
              No passive video lectures. Build mental models in the AI Classroom, debug in Virtual Labs, teach concepts back in Reverse Classroom, and test your speed in live Code Battles.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#111] bg-white px-4 py-2 text-xs font-bold text-[#111] shadow-[0_3px_0_#111]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e] animate-pulse" />
              AI Classroom · Virtual Labs · Reverse Classroom · Code Battles
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="nb-card rounded-3xl bg-white p-6 sm:p-8 divide-y-2 divide-dashed divide-[#111]/12">
              {methodSteps.map((s) => (
                <div
                  key={s.num}
                  className="flex items-start gap-4 py-4 first:pt-0 last:pb-0 transition-transform duration-200 hover:translate-x-1"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#111] bg-[#f7e2d4] font-display text-xs font-black text-[#111]">
                    {s.num}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#111]">{s.title}</h3>
                    <p className="mt-0.5 text-sm text-[#111]/70">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
