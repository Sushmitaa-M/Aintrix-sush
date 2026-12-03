import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, ArrowRight, Sparkles, Cpu, Brain, Layers, Orbit } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import SplitReveal from "../components/SplitReveal";
import ProgressiveText from "../components/ProgressiveText";
import MagneticButton from "../components/MagneticButton";
import TiltCard from "../components/TiltCard";
import EcosystemExperience from "../components/EcosystemExperience";
import { TIMELINE, STATS, PHILOSOPHY } from "../lib/content";
import { useScrollSignal } from "../store/scrollStore";

gsap.registerPlugin(ScrollTrigger);

/* -------------------------------------------------- KineticTitle */
function KineticTitle({ text, className = "", wordClassName = "", delay = 0.08, testId }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;
    const unsub = useScrollSignal.subscribe((st) => {
      const vel = st.velocity;
      const el = rootRef.current;
      if (!el) return;
      const sy = 1 + Math.min(Math.abs(vel) / 300, 0.1) * Math.sign(vel || 1);
      const sx = 1 - Math.min(Math.abs(vel) / 560, 0.04);
      el.style.transform = `scale(${sx}, ${sy})`;
    });
    return () => unsub();
  }, []);

  return (
    <span
      ref={rootRef}
      className={`inline-block will-change-transform origin-left transition-transform duration-150 ease-out ${className}`}
      data-testid={testId}
    >
      <motion.span
        className={`inline-block whitespace-nowrap ${wordClassName}`}
        initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
        animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
      >
        {text}
      </motion.span>
    </span>
  );
}

/* -------------------------------------------------- AnimatedNumber */
function AnimatedNumber({ value, testId }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const numeric = parseInt(String(value).replace(/[^\d]/g, ""), 10);
    if (!Number.isFinite(numeric)) return;
    const suffix = String(value).replace(/[\d]/g, "");
    const obj = { n: 0 };
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 88%",
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          n: numeric,
          duration: 1.5,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = Math.round(obj.n) + suffix;
          },
        });
      },
    });
    return () => st.kill();
  }, [value]);
  return (
    <span ref={ref} data-testid={testId}>
      0{String(value).replace(/[\d]/g, "")}
    </span>
  );
}

/* -------------------------------------------------- ProgressRail */
function ProgressRail() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const unsub = useScrollSignal.subscribe((s) => setP(s.progress));
    return () => unsub();
  }, []);
  const chapter = Math.min(7, Math.floor(p * 7) + 1);
  return (
    <div
      className="fixed top-1/2 -translate-y-1/2 right-6 z-30 pointer-events-none hidden xl:flex flex-col items-end gap-3 text-[10px] font-mono uppercase tracking-[0.28em] text-muted"
      data-testid="scroll-rail"
    >
      <div className="text-white/85">0{chapter}/07</div>
      <div className="h-36 w-[1.5px] bg-white/15 rounded-full relative overflow-hidden">
        <div
          className="absolute inset-x-0 top-0 rounded-full bg-white"
          style={{
            height: `${p * 100}%`,
            transition: "height 180ms linear",
          }}
        />
      </div>
      <div>{Math.round(p * 100).toString().padStart(2, "0")}%</div>
    </div>
  );
}

const DISCIPLINES = [
  {
    code: "01",
    role: "Intelligence Core",
    title: "Artificial Intelligence",
    desc: "Foundation models, agentic reasoning, and multimodal intelligence systems.",
    icon: Brain,
  },
  {
    code: "02",
    role: "Silicon Architecture",
    title: "Semiconductor Design",
    desc: "Domain-specific accelerators purpose-built for edge inference and autonomy.",
    icon: Cpu,
  },
  {
    code: "03",
    role: "Autonomous Systems",
    title: "Robotics & Automation",
    desc: "Real-time spatial perception, manipulation, and industrial autonomy stacks.",
    icon: Orbit,
  },
  {
    code: "04",
    role: "Creative Infrastructure",
    title: "Ryzeworks Division",
    desc: "Brand architecture, media systems, and digital ecosystems engineered for scale.",
    icon: Sparkles,
  },
  {
    code: "05",
    role: "Global Scale",
    title: "Industrial Operations",
    desc: "Logistics, enterprise IT, apparel, and closed-loop sustainable food systems.",
    icon: Layers,
  },
];

/* -------------------------------------------------- Home */
export default function Home() {
  const heroRef = useRef(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroTitleY = useTransform(heroProgress, [0, 1], [0, -120]);
  const heroSubY = useTransform(heroProgress, [0, 1], [0, -60]);
  const heroOpacity = useTransform(heroProgress, [0, 0.85], [1, 0]);
  const heroBlur = useTransform(heroProgress, [0, 1], ["blur(0px)", "blur(5px)"]);

  const philosophyRef = useRef(null);
  const { scrollYProgress: quoteProgress } = useScroll({
    target: philosophyRef,
    offset: ["start start", "end start"],
  });
  const quoteOpacity = useTransform(quoteProgress, [0, 0.72], [1, 0]);
  const quoteY = useTransform(quoteProgress, [0, 0.85], [0, -48]);
  const quoteBlur = useTransform(quoteProgress, [0, 0.78], ["blur(0px)", "blur(4px)"]);

  return (
    <>
      <ProgressRail />

      {/* ============================================================ 1. HERO */}
      <section
        ref={heroRef}
        className="relative min-h-[100svh] w-full overflow-hidden morph-section"
        data-testid="hero-section"
        data-cursor="scene"
        data-cursor-label="Hover · Move Particles"
      >
        <motion.div
          style={{ opacity: heroOpacity, filter: heroBlur }}
          className="relative z-10 min-h-[100svh] max-w-[1600px] mx-auto px-6 md:px-10 flex flex-col justify-between pt-28 pb-14"
        >
          {/* Top HUD meta */}
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.28em] text-smoke">
            <span className="inline-flex items-center gap-2.5" data-testid="hero-eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]" />
              AINTRIX Global · Est. 2025
            </span>
            <span className="hidden md:inline-flex items-center gap-3 text-muted">
              <span className="text-smoke">001 / 007</span>
              <span className="h-px w-8 bg-white/20" />
              <span>India — Global</span>
            </span>
          </div>

          {/* Left-focused hero headline */}
          <motion.div style={{ y: heroTitleY }} className="max-w-3xl my-auto py-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/15 bg-[#111111]/75 backdrop-blur-md text-[10px] font-mono uppercase tracking-[0.28em] text-smoke mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              A Multi-Sector Innovation Company
            </div>

            <h1
              className="font-display leading-[1.02] tracking-crush text-white select-none"
              style={{ fontSize: "clamp(44px, 6.8vw, 128px)" }}
              data-testid="hero-title"
            >
              <div className="overflow-hidden py-1">
                <KineticTitle text="Engineering" delay={0.08} testId="hero-title-word-1" />
              </div>
              <div className="overflow-hidden italic font-light tracking-[-0.025em] py-1">
                <KineticTitle
                  text="Tomorrow."
                  delay={0.18}
                  wordClassName="text-gradient-neural pr-4 pb-1"
                  testId="hero-title-word-2"
                />
              </div>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.85, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 max-w-lg text-smoke text-base leading-relaxed"
            >
              A future-focused multi-sector enterprise building intelligent technologies,
              creative infrastructure, and sustainable businesses across eight industries.
            </motion.p>
          </motion.div>

          {/* Bottom CTAs + Interactive hint */}
          <motion.div
            style={{ y: heroSubY }}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-6"
          >
            <div className="flex flex-wrap items-center gap-4">
              <MagneticButton
                as={Link}
                to="/ecosystem"
                data-testid="hero-cta-explore"
                data-cursor="button"
                data-cursor-label="Enter ecosystem"
                className="btn-futuristic px-7 py-3.5 rounded-full text-sm font-medium"
              >
                Explore Ecosystem <ArrowUpRight size={16} />
              </MagneticButton>
              <MagneticButton
                as={Link}
                to="/contact"
                data-testid="hero-cta-contact"
                data-cursor="button"
                data-cursor-label="Get in touch"
                className="btn-futuristic-outline px-7 py-3.5 rounded-full text-sm tracking-wide"
              >
                Contact <ArrowRight size={16} />
              </MagneticButton>
            </div>

            <div className="hidden md:flex items-center gap-3 text-[10px] font-mono uppercase tracking-[0.26em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-white/75" />
              Move cursor to interact with neural particles
            </div>
          </motion.div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-6 right-6 md:right-10 z-10 text-[10px] font-mono uppercase tracking-[0.28em] text-smoke flex items-center gap-2"
          animate={{ y: [0, 5, 0] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
        >
          <span>Scroll to explore</span>
          <span className="w-6 h-px bg-white/50" />
        </motion.div>
      </section>

      {/* ============================================================ 2. MARQUEE */}
      <section
        className="relative overflow-hidden py-3 border-y border-white/[0.12] bg-[#0a0a0a]/80 flex items-center"
        data-testid="marquee-section"
      >
        <div className="marquee-track items-center font-display font-light tracking-[-0.03em] text-[26px] sm:text-[34px] lg:text-[46px] leading-[1.15] text-white/90">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center gap-8 md:gap-10 pr-8 md:pr-10 whitespace-nowrap">
              <span>Intelligence</span>
              <span className="text-muted">·</span>
              <span>Robotics</span>
              <span className="text-muted">·</span>
              <span>Silicon</span>
              <span className="text-muted">·</span>
              <span className="italic font-light text-gradient-neural pr-1">Ryzeworks</span>
              <span className="text-muted">·</span>
              <span>Fashion</span>
              <span className="text-muted">·</span>
              <span>Logistics</span>
              <span className="text-muted">·</span>
              <span>Food Systems</span>
              <span className="text-muted">·</span>
              <span>IT</span>
              <span className="text-muted">·</span>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================ 3. MANIFESTO */}
      <section
        className="py-28 md:py-40 max-w-[1600px] mx-auto px-6 md:px-10 relative morph-section"
        data-testid="manifesto-section"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke sticky top-28 flex items-center gap-3">
              <span className="w-6 h-px bg-white/50" />
              (01) Manifesto
            </div>
          </div>
          <div className="md:col-span-9">
            <ProgressiveText
              as="p"
              testId="manifesto-progressive"
              className="font-display tracking-tight2 leading-[1.12] text-white text-2xl md:text-4xl lg:text-[2.75rem]"
              text="AINTRIX Global was formed from a simple premise. The next century of technology will not belong to specialists. It will belong to organizations that move fluidly between silicon and cinema, between models and matter. We build compound value across disciplines, geographies, and time horizons — with the patience of research and the urgency of craft."
              minWeight={200}
              maxWeight={800}
            />
          </div>
        </div>
      </section>

      {/* ============================================================ 4. STATS / INNOVATION CORE */}
      <section className="py-24 md:py-32 relative morph-section" data-testid="stats-section">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-4 flex items-center gap-3">
                <span className="w-6 h-px bg-white/50" /> (02) Research &amp; Innovation
              </div>
              <SplitReveal
                as="h2"
                text="Engineered for long-horizon scale."
                className="font-display text-3xl md:text-5xl tracking-crush leading-[0.96] text-white max-w-2xl"
              />
            </div>
            <Link
              to="/research"
              className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.24em] text-smoke hover:text-white transition-colors"
            >
              Explore Research <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {STATS.map((s, i) => (
              <TiltCard
                key={s.label}
                maxTilt={4}
                className="glass-panel rounded-2xl p-6 md:p-8 hover:border-white/30 transition-colors duration-300"
              >
                <motion.div
                  initial={{ opacity: 0, y: 32, filter: "blur(8px)" }}
                  whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  viewport={{ once: true, margin: "-10%" }}
                  transition={{ duration: 0.8, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div
                    className="h-[1.5px] w-9 rounded-full mb-7"
                    style={{
                      background: "linear-gradient(90deg, #ffffff, rgba(255,255,255,0.2))",
                    }}
                  />
                  <div className="font-display text-4xl md:text-6xl tracking-crush leading-none text-white">
                    <AnimatedNumber value={s.value} testId={`stat-${i}`} />
                  </div>
                  <div className="mt-3.5 text-[10px] font-mono uppercase tracking-[0.25em] text-smoke">
                    {s.label}
                  </div>
                </motion.div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ 5. PHILOSOPHY */}
      <section
        ref={philosophyRef}
        className="pt-24 md:pt-32 pb-10 md:pb-16 relative morph-section"
        data-testid="philosophy-section"
      >
        <motion.div
          style={{ opacity: quoteOpacity, y: quoteY, filter: quoteBlur }}
          className="max-w-[1600px] mx-auto px-6 md:px-10 will-change-transform"
        >
          <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-8 flex items-center gap-3">
            <span className="w-6 h-px bg-white/50" /> (03) Philosophy
          </div>
          <SplitReveal
            as="blockquote"
            testId="philosophy-quote"
            text={`" ${PHILOSOPHY} "`}
            className="font-display text-3xl md:text-5xl lg:text-[5.2vw] tracking-crush leading-[1.02] text-white max-w-[1320px]"
            textClassName="text-gradient-subtle"
            stagger={0.04}
          />
          <div className="mt-10 flex items-center gap-4 text-[11px] font-mono uppercase tracking-[0.28em] text-muted">
            <span className="w-10 h-px bg-white/40" /> AINTRIX Corporate Doctrine
          </div>
        </motion.div>
      </section>

      {/* ============================================================ 6. IMMERSIVE 3D ECOSYSTEM STORYTELLING */}
      <EcosystemExperience mode="embedded" testId="ecosystem-preview" />

      {/* ============================================================ 7. TIMELINE */}
      <section className="pt-14 md:pt-20 pb-24 md:pb-32 relative morph-section" data-testid="timeline-section">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 85% 75% at 32% 50%, rgba(5, 5, 5, 0.72) 0%, rgba(5, 5, 5, 0.32) 60%, transparent 100%)",
          }}
        />
        <div className="relative z-10 max-w-[1600px] mx-auto px-6 md:px-10">
          <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-12 flex items-center gap-3">
            <span className="w-6 h-px bg-white/50" /> (05) Journey
          </div>

          <div className="relative pl-6 md:pl-10 border-l border-white/[0.15] space-y-8 md:space-y-12">
            {TIMELINE.map((t, i) => (
              <motion.div
                key={t.year}
                initial={{ opacity: 0, x: -24, filter: "blur(6px)" }}
                whileInView={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-12%" }}
                transition={{ duration: 0.8, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="relative grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 pt-1"
              >
                <span className="absolute -left-[29px] md:-left-[45px] top-3 h-2 w-2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
                <div className="md:col-span-3 font-display text-4xl md:text-5xl tracking-crush leading-none text-gradient-neural">
                  {t.year}
                </div>
                <div className="md:col-span-4 font-display text-xl md:text-2xl tracking-tight2 leading-[1.15] text-white">
                  {t.title}
                </div>
                <div className="md:col-span-5 text-smoke text-[14px] md:text-[15px] leading-relaxed self-center">
                  {t.body}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ 8. MULTIDISCIPLINARY LEADERSHIP & INVESTORS */}
      <section className="py-24 md:py-32 relative morph-section border-t border-white/[0.12]">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-4 flex items-center gap-3">
                <span className="w-6 h-px bg-white/50" /> (06) Leadership &amp; Compound Model
              </div>
              <h2 className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] text-white max-w-3xl">
                Founders, engineers, designers, researchers.
              </h2>
            </div>
            <Link
              to="/about"
              className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.24em] text-smoke hover:text-white transition-colors"
            >
              About AINTRIX <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {DISCIPLINES.map((item, idx) => (
              <motion.div
                key={item.code}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-8%" }}
                transition={{ duration: 0.7, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              >
                <TiltCard
                  maxTilt={5}
                  className="h-full rounded-2xl border border-white/[0.15] bg-[#171717]/80 backdrop-blur-xl p-6 flex flex-col justify-between overflow-hidden group hover:border-white/40 transition-colors duration-500"
                >
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-6">
                      <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-muted">
                        {item.role}
                      </span>
                      <item.icon size={17} className="text-smoke group-hover:text-white transition-colors" />
                    </div>
                    <h3 className="font-display text-xl tracking-tight2 text-white mb-2.5">
                      {item.title}
                    </h3>
                    <p className="text-smoke text-sm leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="relative z-10 mt-6 pt-4 border-t border-white/[0.1] flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-muted">
                    <span>Division {item.code}</span>
                    <span className="text-smoke">AINTRIX</span>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>

          {/* Investor & Partner Overview bar */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="mt-12 glass-panel rounded-2xl p-7 md:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-smoke mb-2.5">
                Investor Relations &amp; Strategic Partners
              </div>
              <h3 className="font-display text-2xl md:text-3xl tracking-tight2 text-white">
                Request our confidential investor overview.
              </h3>
              <p className="mt-2 text-smoke text-sm max-w-2xl leading-relaxed">
                Detailed documentation covering AINTRIX Global's multi-sector strategy, Ryzeworks creative
                infrastructure, silicon roadmap, and 2026–2028 horizons.
              </p>
            </div>
            <MagneticButton
              as={Link}
              to="/contact"
              className="btn-futuristic px-7 py-3.5 rounded-full text-sm font-medium shrink-0"
            >
              Request Investor Deck <ArrowUpRight size={16} />
            </MagneticButton>
          </motion.div>
        </div>
      </section>

      {/* ============================================================ 9. FINAL CTA */}
      <section className="py-28 md:py-40 relative morph-section text-center" data-testid="cta-section">
        <div className="max-w-[1300px] mx-auto px-6 md:px-10">
          <div className="inline-flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-7">
            <span className="w-6 h-px bg-white/40" /> (07) Global Vision <span className="w-6 h-px bg-white/40" />
          </div>
          <SplitReveal
            as="h2"
            testId="cta-title"
            text="Let's build the future together."
            className="font-display text-4xl md:text-6xl lg:text-[6vw] tracking-crush leading-[0.96] text-white mx-auto"
          />
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton
              as={Link}
              to="/contact"
              data-testid="cta-contact-btn"
              data-cursor="button"
              data-cursor-label="Send message"
              className="btn-futuristic px-8 py-4 rounded-full text-sm font-medium"
            >
              Get in touch <ArrowUpRight size={16} />
            </MagneticButton>
            <MagneticButton
              as={Link}
              to="/careers"
              data-testid="cta-careers-btn"
              data-cursor="button"
              data-cursor-label="See roles"
              className="btn-futuristic-outline px-8 py-4 rounded-full text-sm"
            >
              Join the team <ArrowRight size={16} />
            </MagneticButton>
          </div>
        </div>
      </section>
    </>
  );
}
