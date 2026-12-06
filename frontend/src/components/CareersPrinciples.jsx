import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

const PRINCIPLES = [
  {
    key: "craft",
    heading: "Craft over speed",
    description:
      "We ship when the work is ready. We refuse to ship for the sake of shipping.",
    image:
      "https://images.pexels.com/photos/13978499/pexels-photo-13978499.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  },
  {
    key: "horizon",
    heading: "Long horizon",
    description:
      "We invest in research programs that take years to compound. No quarterly noise.",
    image:
      "https://images.unsplash.com/photo-1763372278600-fd0b0997a7b8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODF8MHwxfHNlYXJjaHwzfHxzZW1pY29uZHVjdG9yJTIwbWljcm9jaGlwJTIwY2xvc2UlMjB1cCUyMG1vbm9jaHJvbWV8ZW58MHx8fHwxNzg0NTU4MzE4fDA&ixlib=rb-4.1.0&q=85",
  },
  {
    key: "cross",
    heading: "Cross-discipline",
    description:
      "AI meets creative direction meets industrial engineering. Range wins.",
    image:
      "https://images.pexels.com/photos/29054365/pexels-photo-29054365.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  },
];

export default function CareersPrinciples() {
  const [active, setActive] = useState(0);
  const prefersReduced = useReducedMotion();
  const viewportCfg = { once: true, amount: 0.18 };

  return (
    <section
      className="relative py-16 md:py-20"
      data-testid="careers-principles"
    >
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.75, delay: 0.1, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-white/[0.15] origin-center mb-16 md:mb-20 -mt-16 md:-mt-20"
      />
      <div className="max-w-[1600px] mx-auto px-6 md:px-10">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportCfg}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-8 flex items-center gap-3"
        >
          <span className="w-5 h-px bg-white/50" /> Principles
        </motion.div>

        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportCfg}
          transition={{ duration: 0.8, delay: 0.08, ease: EASE_OUT_EXPO }}
          className="flex flex-col md:flex-row gap-3 md:gap-4"
        >
          {PRINCIPLES.map((p, i) => {
            const isActive = active === i;
            return (
              <button
                key={p.key}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActive(i);
                  }
                }}
                className={`relative overflow-hidden rounded-2xl border bg-[#0a0a0a] cursor-pointer select-none text-left transition-all duration-500 ${
                  isActive
                    ? "border-white/50 shadow-[0_20px_50px_rgba(0,0,0,0.7),0_0_24px_rgba(255,255,255,0.05)]"
                    : "border-white/[0.14] hover:border-white/30"
                }`}
                style={{
                  flexGrow: isActive ? 3 : 1,
                  flexShrink: 1,
                  flexBasis: "0%",
                  minWidth: 0,
                  transition:
                    "flex-grow 0.7s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.45s ease, box-shadow 0.45s ease",
                }}
                data-testid={`principle-panel-${p.key}`}
                type="button"
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent transition-opacity duration-500 z-20"
                  style={{ opacity: isActive ? 1 : 0 }}
                />

                <div className="absolute inset-0 pointer-events-none">
                  <img
                    src={p.image}
                    alt=""
                    className="w-full h-full object-cover grayscale contrast-125"
                    style={{
                      opacity: isActive ? 0.36 : 0.12,
                      transform: isActive ? "scale(1)" : "scale(1.12)",
                      transition: "all 0.7s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                </div>

                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(10,10,10,0.2) 0%, rgba(5,5,5,0.88) 100%)",
                  }}
                />

                <div className="relative z-10 p-6 md:p-8 flex flex-col justify-end h-full min-h-[220px] md:min-h-[360px]">
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={viewportCfg}
                    transition={{ duration: 0.65, delay: 0.14 + i * 0.08, ease: EASE_OUT_EXPO }}
                  >
                    <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-smoke mb-3">
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <h3 className="font-display text-2xl md:text-4xl tracking-crush leading-[0.96] text-white mb-2.5">
                      {p.heading}
                    </h3>
                    <p
                      className="text-smoke text-sm md:text-base leading-relaxed max-w-md"
                      style={{
                        opacity: isActive ? 1 : 0.45,
                        transition: "opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
                      }}
                    >
                      {p.description}
                    </p>
                  </motion.div>
                </div>
              </button>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
