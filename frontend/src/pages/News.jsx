import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import PageHero from "../components/PageHero";
import TiltCard from "../components/TiltCard";
import { api } from "../lib/api";

const CATEGORIES = ["All", "Editorial", "Announcements", "Research", "Product"];

export default function News() {
  const [articles, setArticles] = useState([]);
  const [cat, setCat] = useState("All");

  useEffect(() => {
    api
      .get("/articles", { params: cat !== "All" ? { category: cat } : {} })
      .then((r) => setArticles(Array.isArray(r.data) ? r.data : []))
      .catch(() => setArticles([]));
  }, [cat]);

  const articlesList = Array.isArray(articles) ? articles : [];
  const featured = articlesList[0];
  const rest = articlesList.slice(1);

  return (
    <div className="pt-28">
      <PageHero
        eyebrow="Newsroom"
        title="Announcements, essays, research."
        titleTestId="news-title"
        indexLabel="Editorial Archive"
      />

      {/* Category filters */}
      <section className="max-w-[1600px] mx-auto px-6 md:px-10 border-t border-white/[0.15] py-6">
        <div className="flex flex-wrap items-center gap-3" data-testid="news-filters">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              data-testid={`filter-${c.toLowerCase()}`}
              className={`px-4 py-2 rounded-full border text-xs font-mono uppercase tracking-[0.2em] transition-all duration-300 ${
                cat === c
                  ? "bg-white text-[#050505] border-white"
                  : "border-white/20 bg-[#111111] text-smoke hover:text-white hover:border-white/50"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured && (
        <section className="border-t border-white/[0.15]">
          <Link to={`/news/${featured.slug}`} className="block group" data-testid="news-featured">
            <div className="max-w-[1600px] mx-auto px-6 md:px-10 py-12 md:py-16">
              <TiltCard
                maxTilt={3}
                className="glass-panel rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-0 hover:border-white/40 transition-colors duration-500"
              >
                <div className="md:col-span-6 relative aspect-[16/10] overflow-hidden bg-[#0a0a0a]">
                  {featured.cover_image && (
                    <img
                      src={featured.cover_image}
                      alt={featured.title}
                      className="w-full h-full object-cover grayscale contrast-125 transition-all duration-[1400ms] group-hover:scale-105 group-hover:contrast-150"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#111111]/70" />
                </div>
                <div className="md:col-span-6 p-7 md:p-10 flex flex-col justify-end relative z-10">
                  <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-smoke mb-3.5">
                    {featured.category} · Featured
                  </div>
                  <h2 className="font-display text-2xl md:text-4xl tracking-crush leading-[1.02] mb-5 text-white">
                    {featured.title}
                  </h2>
                  <p className="text-smoke text-sm md:text-base leading-relaxed max-w-lg">
                    {featured.excerpt}
                  </p>
                  <div className="mt-7 text-xs font-mono uppercase tracking-[0.24em] text-white group-hover:text-smoke transition-colors">
                    Read essay →
                  </div>
                </div>
              </TiltCard>
            </div>
          </Link>
        </section>
      )}

      {/* Grid */}
      <section className="max-w-[1600px] mx-auto px-6 md:px-10 py-12 border-t border-white/[0.15]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {rest.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: (i % 3) * 0.05 }}
            >
              <Link to={`/news/${a.slug}`} className="block group h-full" data-testid={`news-card-${i}`}>
                <TiltCard
                  maxTilt={4}
                  className="glass-panel rounded-2xl p-5 md:p-6 h-full hover:border-white/40 transition-colors duration-500"
                >
                  {a.cover_image && (
                    <div className="aspect-[16/10] overflow-hidden rounded-xl border border-white/[0.12] mb-5 bg-[#0a0a0a]">
                      <img
                        src={a.cover_image}
                        alt={a.title}
                        loading="lazy"
                        className="w-full h-full object-cover grayscale contrast-125 transition-all duration-[1300ms] group-hover:scale-105 group-hover:contrast-150"
                      />
                    </div>
                  )}
                  <div className="text-[10px] font-mono uppercase tracking-[0.24em] text-muted mb-2.5">
                    {a.category}
                  </div>
                  <h3 className="font-display text-xl tracking-tight2 leading-[1.15] text-white group-hover:text-smoke transition-colors">
                    {a.title}
                  </h3>
                  <p className="mt-2.5 text-smoke text-sm leading-relaxed">{a.excerpt}</p>
                </TiltCard>
              </Link>
            </motion.div>
          ))}
          {articlesList.length === 0 && (
            <div className="text-smoke text-sm">No articles yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}
