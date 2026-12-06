import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Code2, Users, FileCheck2 } from "lucide-react";
import TiltCard from "./TiltCard";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

const CARDS = [
  {
    key: "projects",
    icon: Code2,
    title: "Real projects",
    description:
      "Ship code, designs, or research that reaches production or public documentation.",
  },
  {
    key: "mentorship",
    icon: Users,
    title: "Deep mentorship",
    description:
      "1:1 pairing with senior team members. Weekly critiques. Written feedback.",
  },
  {
    key: "certificates",
    icon: FileCheck2,
    title: "Certificates & letters",
    description:
      "Every completed program receives an AINTRIX certificate and letter of recommendation.",
  },
];

export default function InternshipBenefits() {
  const prefersReduced = useReducedMotion();
  const viewportCfg = { once: true, amount: 0.2 };

  return (
    <section className="relative py-20" data-testid="internship-benefits">
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.75, delay: 0.1, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-white/[0.15] origin-center mb-20 -mt-20"
      />
      <div className="max-w-[1600px] mx-auto px-6 md:px-10">
        <div className="mb-12">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-4 flex items-center gap-3"
          >
            <span className="w-5 h-px bg-white/50" /> Why join
          </motion.div>
          <motion.h2
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.72, delay: 0.08, ease: EASE_OUT_EXPO }}
            className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] max-w-2xl text-white"
          >
            Build your career before graduation.
          </motion.h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CARDS.map((card, i) => {
            const delay = i * 0.1;
            return (
              <motion.div
                key={card.key}
                initial={prefersReduced ? false : { opacity: 0, y: 28, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={viewportCfg}
                transition={{ duration: 0.75, delay, ease: EASE_OUT_EXPO }}
                className="h-full hover:-translate-y-1 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <TiltCard
                  maxTilt={4}
                  className="group glass-panel rounded-2xl p-7 md:p-8 flex flex-col h-full cursor-default hover:border-white/40 hover:shadow-[0_22px_50px_rgba(0,0,0,0.75),0_0_24px_rgba(255,255,255,0.06)] transition-all duration-500"
                  data-testid={`benefit-card-${card.key}`}
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={viewportCfg}
                    transition={{ duration: 0.55, delay: delay + 0.12, ease: EASE_OUT_EXPO }}
                    className="mb-5 text-white/90 group-hover:text-white transition-all duration-500 origin-left group-hover:scale-110 group-hover:-translate-y-0.5 w-fit"
                  >
                    <card.icon size={24} strokeWidth={1.5} />
                  </motion.div>

                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={viewportCfg}
                    transition={{ duration: 0.6, delay: delay + 0.18, ease: EASE_OUT_EXPO }}
                    className="font-display text-xl md:text-2xl tracking-tight2 leading-tight mb-3 text-white/95 group-hover:text-white transition-colors duration-300"
                  >
                    {card.title}
                  </motion.div>

                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={viewportCfg}
                    transition={{ duration: 0.6, delay: delay + 0.24, ease: EASE_OUT_EXPO }}
                    className="text-smoke text-sm md:text-[15px] leading-relaxed flex-1"
                  >
                    {card.description}
                  </motion.div>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
