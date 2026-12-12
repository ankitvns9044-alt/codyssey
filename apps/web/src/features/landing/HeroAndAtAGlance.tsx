import { Check, ArrowUpRight, ArrowRight, MessageSquare } from 'lucide-react'
import { motion } from 'motion/react'
import { Classroom3DIllustration, VoxelBuddy } from './Illustrations'
import { Reveal } from './SmoothMotion'

export function HeroAndAtAGlance() {
  const checklist = [
    'Build a full-stack team project',
    'Practise GitHub pull requests and code reviews',
    'Work through a mock coding interview',
    'Leave with a project demo you can explain',
  ]

  const stats = [
    { title: '3D Campus', sub: 'Explore & learn live' },
    { title: 'AI Classroom', sub: 'Visual mental models' },
    { title: 'Reverse Class', sub: 'Teach to master' },
    { title: 'Code Battles', sub: 'Compete & earn XP' },
  ]

  return (
    <section className="landing-hero pt-9 sm:pt-14 pb-16 px-4 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* 2-Column Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
            className="lg:col-span-6"
          >
            {/* Top Pill Badge with Voxel Character */}
            <div className="relative inline-flex items-center gap-2.5 rounded-full border-2 border-[#d9ae63] border-b-4 bg-[#fff0cf] py-1.5 pl-3.5 pr-2.5 text-[#684d30]">
              <span className="text-[11px] font-black uppercase tracking-[0.14em]">
                3D LEARNING UNIVERSE
              </span>
              <span className="rounded-full border border-[#30251d]/25 bg-[#bbf7d0] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-[#14532d]">
                CAMPUS LIVE
              </span>
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none -mt-7 -mr-2 hidden sm:block"
              >
                <VoxelBuddy className="w-10 h-10 drop-shadow-sm" />
              </motion.div>
            </div>

            {/* H1 */}
            <h1 className="font-display max-w-[13ch] mt-5 text-[clamp(2.2rem,7vw,4.35rem)] font-bold leading-[1.04] tracking-[-0.045em] text-[#111]">
              Learn software engineering in a <span>3D campus.</span>
            </h1>

            {/* Subtitle */}
            <p className="mt-5 max-w-xl text-base sm:text-lg leading-[1.7] text-[#111]/70">
              Explore the 3D Virtual Campus, learn in the AI Classroom, debug in Virtual Labs,
              teach in Reverse Classroom, and compete in live Code Battles.
            </p>

            {/* CTA Row */}
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ y: 1 }}
                href="/campus"
                className="landing-primary-cta inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold"
              >
                Enter the 3D campus
                <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
              </motion.a>

              <a
                href="#how-it-works"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111] underline decoration-2 underline-offset-4 hover:text-[#ff5a5f] transition-colors"
              >
                See the journey
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            {/* 2x2 Checkmark Grid */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5">
              {checklist.map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-sm font-medium text-[#111]/85">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#bbf7d0] border border-[#14532d]/30 text-[#14532d]">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {/* Meta Line */}
            <p className="mt-5 text-xs font-semibold tracking-wide text-[#111]/60">
              4 live classes and a team sprint each week · Beginner-friendly
            </p>
          </motion.div>

          {/* Right Column: Tilted 3D Classroom Card + Floating Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 24, delay: 0.1 }}
            className="lg:col-span-6 relative flex justify-center lg:justify-end py-4"
          >
            <div className="relative w-full max-w-[540px]">
              {/* Main Tilted Classroom Card */}
              <motion.div
                whileHover={{ rotate: 0, y: -4 }}
                transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                className="landing-hero-preview relative overflow-hidden rounded-[26px] bg-[#fff8f0]"
              >
                <div className="aspect-[14/10] w-full">
                  <Classroom3DIllustration />
                </div>

                {/* LIVE LEARNING Pill inside top-right */}
                <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full border-[1.5px] border-[#111] bg-[#d8f8e5] px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#14532d] shadow-[0_2px_0_#111]">
                  <span className="h-2 w-2 rounded-full bg-[#16a34a] animate-pulse" />
                  LIVE LEARNING
                </div>
              </motion.div>

              {/* Floating Bottom-Left Card */}
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="nb-card-sm absolute -bottom-5 left-4 sm:-left-6 z-20 flex items-center gap-3 rounded-2xl bg-white px-4 py-3"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-[#ffc96d]">
                  <MessageSquare className="h-5 w-5 text-[#111]" />
                </div>
                <div>
                  <div className="text-xs font-black text-[#111]">Real mentors, live</div>
                  <div className="text-[11px] font-medium text-[#111]/65">Ask. Try. Get unstuck.</div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* 3. Program at a Glance Bar */}
        <Reveal delay={0.12}>
          <div className="landing-program-strip mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.title}
                className="bg-[#fffcf8] px-4 py-5 text-center sm:px-6 sm:text-left"
              >
                <div className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111]">
                  {stat.title}
                </div>
                <div className="mt-0.5 text-xs sm:text-sm font-medium text-[#111]/65">{stat.sub}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
