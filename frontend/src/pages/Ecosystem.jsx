import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import PageHero from "../components/PageHero";
import { DIVISIONS } from "../lib/content";

const DIVISION_VENTURES = {
  it: {
    label: "IT Venture",
    name: "Shadows Sphere",
  },
};

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

function DivisionRow({ division, index }) {
  const rowRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const imageLeft = index % 2 === 1;
  const textDir = imageLeft ? 1 : -1; // odd rows: text from left (-1); even rows: text from right (+1)
  const imgDir = -textDir;
  const venture = DIVISION_VENTURES[division.key];
  const isRyze = division.key === "ryze";

  const { scrollYProgress } = useScroll({
    target: rowRef,
    offset: ["start end", "end start"],
  });

  // Subtle vertical parallax (wrapped outside CSS hover transforms to prevent conflicts)
  const imageParallaxY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [14, -14]);
  const numberParallaxY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [12, -12]);
  const textParallaxY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [6, -6]);

  const viewportCfg = { once: true, amount: 0.18 };

  return (
    <article
      ref={rowRef}
      data-testid={`ecosystem-item-${division.key}`}
      className="group flex flex-col md:flex-row items-center justify-between gap-10 md:gap-14 lg:gap-20"
    >
      {/* Editorial Text Column */}
      <motion.div
        style={{ y: textParallaxY }}
        className={`relative w-full md:w-[54%] max-w-xl pt-8 md:pt-10 md:pl-12 ${
          imageLeft ? "md:order-2" : "md:order-1"
        }`}
      >
        {/* 2. Large low-opacity background index number */}
        <motion.span
          aria-hidden="true"
          style={{ y: numberParallaxY }}
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportCfg}
          transition={{ duration: 0.85, delay: 0.12, ease: EASE_OUT_EXPO }}
          className="pointer-events-none select-none font-display font-bold text-[96px] sm:text-[116px] md:text-[134px] leading-none tracking-tight text-white/[0.07] group-hover:text-white/[0.11] transition-colors duration-700 absolute -top-2 left-0 z-0"
        >
          {division.n}
        </motion.span>

        <div className="relative z-10">
          {/* 1. Category / Eyebrow label */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, x: textDir * 18, y: 10 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.65, delay: 0.05, ease: EASE_OUT_EXPO }}
            className="flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-[0.26em] text-smoke mb-4"
          >
            <span className="w-8 h-px bg-white/45 group-hover:w-10 group-hover:bg-white/75 transition-all duration-500" />
            <span>
              {division.n} · {division.tag}
            </span>
            {division.featured && (
              <span className="px-2.5 py-0.5 rounded-full border border-white/25 bg-[#121212] text-[10px] tracking-[0.22em] text-white">
                Featured Division
              </span>
            )}
          </motion.div>

          {/* 3. Division Title */}
          <motion.h2
            initial={prefersReduced ? false : { opacity: 0, x: textDir * 24, y: 16 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.78, delay: 0.2, ease: EASE_OUT_EXPO }}
            className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] tracking-tight2 leading-[1.08] text-white/90 group-hover:text-white transition-colors duration-500 mb-4"
          >
            {division.name}
          </motion.h2>

          {/* 4. Division Description & Venture */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, x: textDir * 18, y: 12 }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.78, delay: 0.32, ease: EASE_OUT_EXPO }}
          >
            <p className="text-smoke text-sm sm:text-[15px] leading-relaxed max-w-lg">
              {division.body}
            </p>

            {venture && (
              <div
                className="mt-5 inline-flex items-center gap-3 px-3.5 py-2 rounded-lg border border-white/[0.14] group-hover:border-white/30 bg-[#0b0b0b] transition-colors duration-500"
                data-testid={`ecosystem-venture-${division.key}`}
              >
                <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-muted">
                  {venture.label}
                </span>
                <span className="h-3 w-px bg-white/20" />
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-white">
                  {venture.name}
                </span>
              </div>
            )}
          </motion.div>

          {/* 5. CTA Link */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.65, delay: 0.44, ease: EASE_OUT_EXPO }}
            className="mt-6"
          >
            {isRyze ? (
              <a
                href="https://www.ryzeworks.tech"
                target="_blank"
                rel="noopener noreferrer"
                className="group/cta inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.24em] text-white/90 hover:text-white transition-colors duration-300"
              >
                <span>Explore Ryzeworks</span>
                <ArrowUpRight
                  size={14}
                  className="transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover/cta:translate-x-1 group-hover/cta:-translate-y-1"
                />
              </a>
            ) : (
              <Link
                to="/contact"
                className="group/cta inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.24em] text-smoke hover:text-white transition-colors duration-300"
              >
                <span>Explore division</span>
                <ArrowRight
                  size={14}
                  className="transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover/cta:translate-x-1.5"
                />
              </Link>
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* Controlled Compact Monochrome Image Column (~30-38% width, 4:3) */}
      <motion.div
        style={{ y: imageParallaxY }}
        className={`w-full md:w-[36%] max-w-[360px] shrink-0 ${
          imageLeft ? "md:order-1" : "md:order-2"
        }`}
      >
        <motion.div
          initial={
            prefersReduced
              ? false
              : {
                  opacity: 0,
                  x: imgDir * 28,
                  scale: 0.96,
                  clipPath: imageLeft
                    ? "inset(0 18% 0 0 round 12px)"
                    : "inset(0 0 0 18% round 12px)",
                }
          }
          whileInView={{
            opacity: 1,
            x: 0,
            scale: 1,
            clipPath: "inset(0 0% 0 0% round 12px)",
          }}
          viewport={viewportCfg}
          transition={{ duration: 0.98, delay: 0.1, ease: EASE_OUT_EXPO }}
          className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/[0.14] group-hover:border-white/35 bg-[#0a0a0a] shadow-[0_20px_50px_rgba(0,0,0,0.65)] group-hover:shadow-[0_24px_60px_rgba(255,255,255,0.04),0_20px_50px_rgba(0,0,0,0.8)] transition-[border-color,box-shadow] duration-700"
        >
          <img
            src={division.image}
            alt={division.name}
            loading="lazy"
            className="w-full h-full object-cover grayscale contrast-125 brightness-95 group-hover:scale-[1.035] group-hover:brightness-110 group-hover:contrast-[1.3] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/45 via-transparent to-black/15" />
          {/* Restrained monochrome top-edge light reflection on hover */}
          <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        </motion.div>
      </motion.div>
    </article>
  );
}

export default function Ecosystem() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="pt-28 bg-[#050505]">
      <PageHero
        eyebrow="The Ecosystem"
        title="Building the future across industries."
        titleTestId="ecosystem-title"
        subtitle="Eight divisions. One shared discipline. AINTRIX operates as a compound organization — our research in one industry accelerates our craft in another."
        indexLabel="08 Divisions"
      />

      {/* Subtle animated entry divider into the editorial showcase */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.8, delay: 0.15, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-gradient-to-r from-transparent via-white/[0.18] to-transparent origin-center"
      />

      <section
        className="overflow-x-clip py-16 md:py-24"
        data-testid="ecosystem-list"
      >
        <div className="max-w-[1220px] mx-auto px-6 md:px-10 space-y-20 md:space-y-28">
          {DIVISIONS.map((d, i) => (
            <DivisionRow key={d.key} division={d} index={i} />
          ))}
        </div>

        {/* Graceful closing divider before Footer */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, scaleX: 0.85 }}
          whileInView={{ opacity: 1, scaleX: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.9, ease: EASE_OUT_EXPO }}
          className="max-w-[1220px] mx-auto px-6 md:px-10 mt-20 md:mt-24"
        >
          <div className="w-full h-px bg-gradient-to-r from-transparent via-white/[0.16] to-transparent" />
        </motion.div>
      </section>
    </div>
  );
}
