import { MessageCircle, Globe, Mail } from 'lucide-react'
import { motion } from 'motion/react'
import { Reveal } from './SmoothMotion'
import { FloatingVoxelChatbot } from '@/components/ui/voxel-bot-3d'

export function PricingFaqFooter() {
  return (
    <>

      {/* 13. Contact Us + 14. Footer (with subtle square grid background) */}
      <div className="bg-peach-grid border-t border-[#30251d]/10">
        {/* Contact Us Card */}
        <section id="contact" className="py-20 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <Reveal>
              <div className="nb-card rounded-3xl bg-white p-8 sm:p-11 text-center">
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#111]">Contact Us</h3>
                <p className="mt-2 text-sm sm:text-base text-[#111]/70">
                  Reach out on WhatsApp or follow us for updates.
                </p>

                <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <motion.a
                    whileHover={{ y: -3 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    href="https://wa.me/916009954997"
                    target="_blank"
                    rel="noreferrer"
                    className="nb-card-sm flex items-center gap-3 rounded-2xl bg-[#fffaf4] px-4 py-3.5 text-left"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#111] bg-[#f7e2d4]">
                      <MessageCircle className="h-5 w-5 text-[#111]" />
                    </span>
                    <span className="text-sm font-extrabold text-[#111] truncate">
                      WhatsApp: 6009954997
                    </span>
                  </motion.a>

                  <motion.a
                    whileHover={{ y: -3 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    href="https://instagram.com"
                    target="_blank"
                    rel="noreferrer"
                    className="nb-card-sm flex items-center gap-3 rounded-2xl bg-[#fffaf4] px-4 py-3.5 text-left"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#111] bg-[#f7e2d4]">
                      <Globe className="h-5 w-5 text-[#111]" />
                    </span>
                    <span className="text-sm font-extrabold text-[#111]">Instagram</span>
                  </motion.a>

                  <motion.a
                    whileHover={{ y: -3 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    href="mailto:replymycodyssey@gmail.com"
                    className="nb-card-sm flex items-center gap-3 rounded-2xl bg-[#fffaf4] px-4 py-3.5 text-left"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#111] bg-[#f7e2d4]">
                      <Mail className="h-5 w-5 text-[#111]" />
                    </span>
                    <span className="text-sm font-extrabold text-[#111] truncate">
                      replymycodyssey@gmail.com
                    </span>
                  </motion.a>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </div>

      {/* 16. Floating 3D Voxel AI Chatbot */}
      <FloatingVoxelChatbot studentName="Explorer" />
    </>
  )
}
