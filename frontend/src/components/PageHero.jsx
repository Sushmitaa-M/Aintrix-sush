import React from "react";
import { motion } from "framer-motion";
import SplitReveal from "./SplitReveal";

/**
 * PageHero — unified monochrome page header with balanced, controlled typography.
 */
export default function PageHero({
  eyebrow,
  title,
  titleTestId,
  eyebrowTestId,
  subtitle,
  indexLabel,
  className = "",
}) {
  return (
    <section className={`relative max-w-[1600px] mx-auto px-6 md:px-10 pt-14 pb-16 ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-center justify-between mb-5"
      >
        <div
          className="inline-flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.28em] text-smoke"
          data-testid={eyebrowTestId}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
          {eyebrow}
        </div>
        {indexLabel && (
          <div className="hidden md:block text-[10px] font-mono uppercase tracking-[0.28em] text-muted">
            {indexLabel}
          </div>
        )}
      </motion.div>

      <SplitReveal
        as="h1"
        testId={titleTestId}
        text={title}
        className="font-display text-4xl md:text-6xl lg:text-[5.5vw] tracking-crush leading-[0.95] text-white"
      />

      {subtitle && (
        <motion.p
          initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.85, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl mt-8 text-smoke text-base md:text-lg leading-relaxed"
        >
          {subtitle}
        </motion.p>
      )}
    </section>
  );
}
