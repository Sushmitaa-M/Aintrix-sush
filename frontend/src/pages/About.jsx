import React from "react";
import { motion } from "framer-motion";
import { Brain, Cpu, Orbit, Sparkles, Layers } from "lucide-react";
import SplitReveal from "../components/SplitReveal";
import ProgressiveText from "../components/ProgressiveText";
import PageHero from "../components/PageHero";
import TiltCard from "../components/TiltCard";
import { TIMELINE, PHILOSOPHY } from "../lib/content";

const LEADERSHIP_PILLARS = [
  { code: "01", role: "Artificial Intelligence", title: "Intelligence Core", icon: Brain },
  { code: "02", role: "Semiconductor Design", title: "Custom Silicon", icon: Cpu },
  { code: "03", role: "Robotics", title: "Autonomous Systems", icon: Orbit },
  { code: "04", role: "Creative Infrastructure", title: "Ryzeworks Division", icon: Sparkles },
  { code: "05", role: "Industrial Operations", title: "Global Scale", icon: Layers },
];

export default function About() {
  return (
    <div className="pt-28">
      <PageHero
        eyebrow="About AINTRIX"
        eyebrowTestId="about-eyebrow"
        title="A future engineered across disciplines."
        titleTestId="about-hero-title"
        indexLabel="Company Profile · Est. 2025"
      />

      {/* Vision progressive */}
      <section className="max-w-[1600px] mx-auto px-6 md:px-10 py-20 border-t border-white/[0.15]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke sticky top-28 flex items-center gap-3">
              <span className="w-5 h-px bg-white/50" /> Vision
            </div>
          </div>
          <div className="md:col-span-9">
            <ProgressiveText
              as="p"
              testId="about-vision-text"
              className="font-display tracking-tight2 leading-[1.12] text-white text-2xl md:text-4xl"
              text="To be a globally scalable innovation company. To build the future across industries — with a commitment to sustainability, discipline, and continuous invention."
            />
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="max-w-[1600px] mx-auto px-6 md:px-10 py-20 border-t border-white/[0.15]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke sticky top-28 flex items-center gap-3">
              <span className="w-5 h-px bg-white/50" /> Mission
            </div>
          </div>
          <div className="md:col-span-9">
            <ProgressiveText
              as="p"
              testId="about-mission-text"
              className="font-display tracking-tight2 leading-[1.12] text-white text-2xl md:text-4xl"
              text="Create long-term impact through technology, research, innovation, and responsible business development. Build solutions across multiple industries while maintaining sustainability and continuous innovation."
            />
          </div>
        </div>
      </section>

      {/* Philosophy quote */}
      <section className="py-24 border-t border-white/[0.15]">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10">
          <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-7 flex items-center gap-3">
            <span className="w-5 h-px bg-white/50" /> Philosophy
          </div>
          <SplitReveal
            as="blockquote"
            text={`" ${PHILOSOPHY} "`}
            className="font-display text-3xl md:text-5xl lg:text-[5.2vw] tracking-crush leading-[1.02] text-white"
            textClassName="text-gradient-subtle"
          />
        </div>
      </section>

      {/* Timeline */}
      <section
        className="max-w-[1600px] mx-auto px-6 md:px-10 py-20 border-t border-white/[0.15]"
        data-testid="about-timeline"
      >
        <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-12 flex items-center gap-3">
          <span className="w-5 h-px bg-white/50" /> Timeline
        </div>
        <div className="relative pl-6 md:pl-10 border-l border-white/[0.15] space-y-8">
          {TIMELINE.map((t, i) => (
            <motion.div
              key={t.year}
              initial={{ opacity: 0, x: -20, filter: "blur(6px)" }}
              whileInView={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              viewport={{ once: true, margin: "-12%" }}
              transition={{ duration: 0.7, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="relative grid grid-cols-1 md:grid-cols-12 gap-5 pt-3"
            >
              <span className="absolute -left-[29px] md:-left-[45px] top-5 h-2 w-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
              <div className="md:col-span-3 font-display text-4xl md:text-5xl tracking-crush text-gradient-neural">
                {t.year}
              </div>
              <div className="md:col-span-5 font-display text-xl md:text-2xl tracking-tight2 text-white">
                {t.title}
              </div>
              <div className="md:col-span-4 text-smoke text-[15px] leading-relaxed self-center">
                {t.body}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Leadership */}
      <section className="max-w-[1600px] mx-auto px-6 md:px-10 py-20 border-t border-white/[0.15]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 mb-12">
          <div className="md:col-span-4">
            <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-5 flex items-center gap-3">
              <span className="w-5 h-px bg-white/50" /> Leadership
            </div>
            <h2 className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] text-white">
              Founders, engineers, designers, researchers.
            </h2>
          </div>
          <div className="md:col-span-8 text-smoke text-base md:text-lg leading-relaxed space-y-5">
            <p>
              AINTRIX Global is led by a cross-disciplinary team spanning artificial intelligence,
              semiconductor design, robotics, creative infrastructure and industrial operations.
            </p>
            <p>
              Our organizational model is compound — leaders across divisions share infrastructure,
              research findings, and long-term strategy. What we build in one division informs what
              we ship in another.
            </p>
            <p>
              We hire from first principles: taste, discipline, and range. We prefer generalists with
              deep specialties over specialists with narrow curiosity.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {LEADERSHIP_PILLARS.map((pillar, i) => (
            <motion.div
              key={pillar.code}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65, delay: i * 0.05 }}
            >
              <TiltCard
                maxTilt={4}
                className="glass-panel rounded-2xl p-6 h-full flex flex-col justify-between hover:border-white/40 transition-colors duration-300"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-muted">
                      {pillar.code}
                    </span>
                    <pillar.icon size={17} className="text-smoke" />
                  </div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-smoke mb-1.5">
                    {pillar.role}
                  </div>
                  <div className="font-display text-xl text-white tracking-tight2">
                    {pillar.title}
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
