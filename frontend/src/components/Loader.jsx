import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useScrollSignal } from "../store/scrollStore";

const LETTERS = ["A", "I", "N", "T", "R", "I", "X"];

export default function Loader() {
  const setSignal = useScrollSignal((s) => s.set);
  const [phase, setPhase] = useState(0); // 0=intro, 1=sweep, 2=exit, 3=done

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setPhase(3);
      setSignal({ loaded: true });
      return;
    }
    const t1 = setTimeout(() => setPhase(1), 850);
    const t2 = setTimeout(() => setPhase(2), 1450);
    const t3 = setTimeout(() => {
      setPhase(3);
      setSignal({ loaded: true });
    }, 2050);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [setSignal]);

  return (
    <AnimatePresence>
      {phase < 3 && (
        <motion.div
          key="loader"
          data-testid="cinematic-loader"
          className="fixed inset-0 z-[9999] bg-[#050505] flex items-center justify-center overflow-hidden"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            clipPath: "inset(0 0 100% 0)",
            transition: { duration: 0.75, ease: [0.85, 0, 0.15, 1] },
          }}
        >
          {/* Ambient monochrome core */}
          <motion.div
            className="absolute w-[75vw] h-[75vw] max-w-[840px] max-h-[840px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,255,255,0.09) 0%, rgba(180,180,180,0.03) 40%, transparent 66%)",
            }}
            animate={{
              scale: phase === 0 ? 0.5 : phase === 1 ? 1.15 : 0.75,
              opacity: phase >= 2 ? 0 : 1,
            }}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Wordmark */}
          <div className="relative flex items-center gap-1 md:gap-2">
            {LETTERS.map((l, i) => (
              <motion.span
                key={i}
                className="font-display tracking-crush text-[13vw] md:text-[8vw] leading-none text-white inline-block"
                initial={{
                  y: (i % 2 === 0 ? -1 : 1) * (70 + i * 12),
                  x: (i - 3) * 24,
                  rotate: (i - 3) * 5,
                  opacity: 0,
                  filter: "blur(14px)",
                }}
                animate={{
                  y: phase >= 2 ? -14 : 0,
                  x: 0,
                  rotate: 0,
                  opacity: 1,
                  filter: "blur(0px)",
                }}
                transition={{
                  duration: 0.85,
                  delay: 0.04 * i,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {l}
              </motion.span>
            ))}
          </div>

          {/* Monochrome light sweep */}
          {phase >= 1 && (
            <motion.div
              className="absolute inset-y-0 w-[34vw] pointer-events-none"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,255,255,0.18), rgba(255,255,255,0.08), transparent)",
              }}
              initial={{ x: "-50vw" }}
              animate={{ x: "120vw" }}
              transition={{ duration: 0.9, ease: [0.85, 0, 0.15, 1] }}
            />
          )}

          {/* Corner meta */}
          <div className="absolute top-6 left-6 md:top-8 md:left-10 text-[10px] font-mono uppercase tracking-[0.35em] text-smoke">
            AINTRIX Global · MMXXVI
          </div>
          <div className="absolute bottom-6 right-6 md:bottom-8 md:right-10 text-[10px] font-mono uppercase tracking-[0.35em] text-white/75">
            Initializing neural core…
          </div>
          <motion.div
            className="absolute bottom-8 left-6 md:left-10 h-px rounded-full"
            style={{
              background: "linear-gradient(90deg, #ffffff, #b0b0b0, #777777)",
            }}
            initial={{ width: 0 }}
            animate={{ width: phase === 0 ? "25%" : phase === 1 ? "68%" : "100%" }}
            transition={{ duration: 0.85, ease: "easeInOut" }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
