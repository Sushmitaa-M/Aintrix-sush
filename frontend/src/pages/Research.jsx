import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import PageHero from "../components/PageHero";
import TiltCard from "../components/TiltCard";
import { api } from "../lib/api";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

export default function Research() {
  const [items, setItems] = useState([]);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    api
      .get("/research")
      .then((r) => setItems(Array.isArray(r.data) ? r.data : []))
      .catch(() => setItems([]));
  }, []);

  const itemList = Array.isArray(items) ? items : [];
  const viewportCfg = { once: true, amount: 0.16 };

  return (
    <div className="pt-28">
      <PageHero
        eyebrow="Research & Innovation"
        title="Research drives every innovation."
        titleTestId="research-title"
        subtitle="A long-horizon research program spanning AI, robotics, semiconductors, creative systems and sustainable food systems. We publish sparingly and share when the work is durable."
        indexLabel="Long-Horizon Program"
      />

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.75, delay: 0.12, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-white/[0.15] origin-center"
      />

      <section className="py-16" data-testid="research-list">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 xl:gap-6 items-stretch">
          {itemList.map((r, i) => {
            const delay = (i % 4) * 0.08;
            return (
              <motion.div
                key={r.id}
                initial={prefersReduced ? false : { opacity: 0, y: 28, filter: "blur(6px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={viewportCfg}
                transition={{ duration: 0.78, delay, ease: EASE_OUT_EXPO }}
                className="h-full min-w-0 hover:-translate-y-1 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <TiltCard
                  maxTilt={4}
                  className="glass-panel rounded-2xl overflow-hidden group h-full flex flex-col hover:border-white/40 hover:shadow-[0_22px_50px_rgba(0,0,0,0.75),0_0_24px_rgba(255,255,255,0.06)] transition-all duration-500"
                  data-testid={`research-card-${i}`}
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20" />
                  {r.cover_image && (
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0.75, scale: 1.07 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={viewportCfg}
                      transition={{ duration: 0.95, delay: delay + 0.06, ease: EASE_OUT_EXPO }}
                      className="aspect-[16/10] shrink-0 overflow-hidden relative bg-[#0a0a0a]"
                    >
                      <img
                        src={r.cover_image}
                        alt={r.title}
                        loading="lazy"
                        className="w-full h-full object-cover grayscale contrast-125 brightness-95 transition-all duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] group-hover:contrast-150 group-hover:brightness-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-transparent opacity-80" />
                    </motion.div>
                  )}
                  <div className="p-5 xl:p-6 relative z-10 flex-1 flex flex-col">
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={viewportCfg}
                      transition={{ duration: 0.55, delay: delay + 0.12, ease: EASE_OUT_EXPO }}
                      className="text-[10px] font-mono uppercase tracking-[0.24em] text-muted group-hover:text-smoke transition-colors duration-300 mb-2"
                    >
                      {r.domain}
                    </motion.div>
                    <motion.h3
                      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={viewportCfg}
                      transition={{ duration: 0.65, delay: delay + 0.18, ease: EASE_OUT_EXPO }}
                      className="font-display text-lg xl:text-xl tracking-tight2 leading-[1.18] mb-2.5 text-white/95 group-hover:text-white transition-colors duration-300"
                    >
                      {r.title}
                    </motion.h3>
                    <motion.p
                      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={viewportCfg}
                      transition={{ duration: 0.65, delay: delay + 0.24, ease: EASE_OUT_EXPO }}
                      className="text-smoke text-[13px] xl:text-sm leading-relaxed"
                    >
                      {r.summary}
                    </motion.p>
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
          {itemList.length === 0 && (
            <div className="col-span-full text-smoke text-sm">No research posts yet.</div>
          )}
        </div>
      </section>

      {/* Roadmap */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        whileInView={{ opacity: 1, scaleX: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-white/[0.15] mt-6 origin-center"
      />
      <section className="py-20 md:py-24">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
            className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-10 flex items-center gap-3"
          >
            <span className="w-5 h-px bg-white/50" /> Roadmap
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                year: "2026",
                title: "First custom silicon tape-out",
                body: "Domain-specific accelerator for edge inference.",
              },
              {
                year: "2027",
                title: "AI foundation model release",
                body: "Multi-modal reasoning across product surfaces.",
              },
              {
                year: "2028",
                title: "Sustainable food pilot expansion",
                body: "Vertical cultivation across multiple cities.",
              },
            ].map((r, idx) => (
              <motion.div
                key={r.year}
                initial={prefersReduced ? false : { opacity: 0, y: 26, filter: "blur(4px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={viewportCfg}
                transition={{ duration: 0.75, delay: idx * 0.1, ease: EASE_OUT_EXPO }}
                className="h-full hover:-translate-y-1 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <TiltCard
                  maxTilt={4}
                  className="glass-panel rounded-2xl p-7 h-full group hover:border-white/40 hover:shadow-[0_22px_50px_rgba(0,0,0,0.75),0_0_24px_rgba(255,255,255,0.06)] transition-all duration-500"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="font-display text-4xl tracking-crush text-gradient-neural transition-transform duration-500 origin-left group-hover:scale-[1.03]">
                    {r.year}
                  </div>
                  <div className="mt-3 font-display text-xl md:text-2xl tracking-tight2 text-white/95 group-hover:text-white transition-colors duration-300">
                    {r.title}
                  </div>
                  <div className="mt-2.5 text-smoke text-sm leading-relaxed">{r.body}</div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
