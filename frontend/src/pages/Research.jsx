import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import PageHero from "../components/PageHero";
import TiltCard from "../components/TiltCard";
import { api } from "../lib/api";

export default function Research() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api
      .get("/research")
      .then((r) => setItems(Array.isArray(r.data) ? r.data : []))
      .catch(() => setItems([]));
  }, []);

  const itemList = Array.isArray(items) ? items : [];

  return (
    <div className="pt-28">
      <PageHero
        eyebrow="Research & Innovation"
        title="Research drives every innovation."
        titleTestId="research-title"
        subtitle="A long-horizon research program spanning AI, robotics, semiconductors, creative systems and sustainable food systems. We publish sparingly and share when the work is durable."
        indexLabel="Long-Horizon Program"
      />

      <section className="border-t border-white/[0.15] py-16" data-testid="research-list">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {itemList.map((r, i) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 32, filter: "blur(6px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.8, delay: (i % 3) * 0.06, ease: [0.16, 1, 0.3, 1] }}
            >
              <TiltCard
                maxTilt={4}
                className="glass-panel rounded-2xl overflow-hidden group h-full hover:border-white/40 transition-colors duration-500"
                data-testid={`research-card-${i}`}
              >
                {r.cover_image && (
                  <div className="aspect-[16/10] overflow-hidden relative bg-[#0a0a0a]">
                    <img
                      src={r.cover_image}
                      alt={r.title}
                      loading="lazy"
                      className="w-full h-full object-cover grayscale contrast-125 transition-all duration-[1300ms] group-hover:scale-105 group-hover:contrast-150"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-transparent opacity-80" />
                  </div>
                )}
                <div className="p-6 md:p-7 relative z-10">
                  <div className="text-[10px] font-mono uppercase tracking-[0.26em] text-muted mb-2.5">
                    {r.domain}
                  </div>
                  <h3 className="font-display text-xl md:text-2xl tracking-tight2 leading-[1.15] mb-3 text-white">
                    {r.title}
                  </h3>
                  <p className="text-smoke text-sm leading-relaxed">{r.summary}</p>
                </div>
              </TiltCard>
            </motion.div>
          ))}
          {itemList.length === 0 && (
            <div className="col-span-full text-smoke text-sm">No research posts yet.</div>
          )}
        </div>
      </section>

      {/* Roadmap */}
      <section className="border-t border-white/[0.15] py-20 md:py-24 mt-6">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10">
          <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-10 flex items-center gap-3">
            <span className="w-5 h-px bg-white/50" /> Roadmap
          </div>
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
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: idx * 0.08 }}
              >
                <TiltCard maxTilt={4} className="glass-panel rounded-2xl p-7 h-full">
                  <div className="font-display text-4xl tracking-crush text-gradient-neural">
                    {r.year}
                  </div>
                  <div className="mt-3 font-display text-xl md:text-2xl tracking-tight2 text-white">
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
