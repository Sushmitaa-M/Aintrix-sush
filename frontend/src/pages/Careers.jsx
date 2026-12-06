import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useForm } from "react-hook-form";
import { Upload, Check, X, Brain, Users, Target, Sparkles, ArrowUpRight } from "lucide-react";
import PageHero from "../components/PageHero";
import MagneticButton from "../components/MagneticButton";
import CareersPrinciples from "../components/CareersPrinciples";
import TiltCard from "../components/TiltCard";
import { api, formatApiError } from "../lib/api";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

export default function Careers() {
  const [jobs, setJobs] = useState([]);
  const [activeJob, setActiveJob] = useState(null);
  const prefersReduced = useReducedMotion();
  const viewportCfg = { once: true, amount: 0.16 };

  useEffect(() => {
    api
      .get("/jobs")
      .then((r) => setJobs(Array.isArray(r.data) ? r.data : []))
      .catch(() => setJobs([]));
  }, []);

  const jobsList = Array.isArray(jobs) ? jobs : [];

  const cultureCards = [
    {
      num: "01",
      title: "Think Deeply",
      text: "We take time to understand the problem before building the solution. Curiosity, research, and thoughtful experimentation drive our work.",
      Icon: Brain,
    },
    {
      num: "02",
      title: "Build Together",
      text: "Great ideas grow through collaboration. We work across disciplines, share knowledge openly, and learn from one another.",
      Icon: Users,
    },
    {
      num: "03",
      title: "Own the Outcome",
      text: "We trust people to take responsibility for their work. From the first idea to the final result, ownership matters.",
      Icon: Target,
    },
    {
      num: "04",
      title: "Keep Exploring",
      text: "Technology never stands still. We encourage continuous learning, experimentation, and the courage to explore what comes next.",
      Icon: Sparkles,
    },
  ];

  return (
    <div className="pt-28">
      <PageHero
        eyebrow="Careers"
        title="Life at AINTRIX."
        titleTestId="careers-title"
        subtitle="Compound organizations require compound people. We hire generalists with deep specialties, and we compensate for range as much as for depth."
        indexLabel="Open Opportunities"
      />

      <CareersPrinciples />

      {/* Open Roles */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        whileInView={{ opacity: 1, scaleX: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-white/[0.15] origin-center"
      />
      <section className="py-20" data-testid="jobs-list">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
            className="flex items-end justify-between mb-12"
          >
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-3 flex items-center gap-3">
                <span className="w-5 h-px bg-white/50" /> Open Roles
              </div>
              <h2 className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] text-white">
                {jobsList.length} positions open.
              </h2>
            </div>
          </motion.div>

          <div className="border-t border-white/[0.15]">
            {jobsList.map((j, i) => (
              <motion.button
                key={j.id}
                onClick={() => setActiveJob(j)}
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewportCfg}
                transition={{ duration: 0.65, delay: (i % 6) * 0.06, ease: EASE_OUT_EXPO }}
                className="w-full text-left grid grid-cols-1 md:grid-cols-12 gap-4 py-7 px-4 border-b border-white/[0.12] group hover:bg-white/[0.045] hover:border-white/30 hover:pl-6 transition-all duration-300"
                data-testid={`job-item-${i}`}
              >
                <div className="md:col-span-5 font-display text-xl md:text-2xl tracking-tight2 leading-tight text-white/95 group-hover:text-white transition-colors duration-300">
                  {j.title}
                </div>
                <div className="md:col-span-3 text-smoke text-xs font-mono uppercase tracking-[0.2em] self-center">
                  {j.department}
                </div>
                <div className="md:col-span-2 text-smoke text-sm self-center">{j.location}</div>
                <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-3 text-muted group-hover:text-white text-sm self-center transition-colors duration-300">
                  <span>{j.type}</span>
                  <ArrowUpRight
                    size={16}
                    className="text-white opacity-50 group-hover:opacity-100 group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300"
                  />
                </div>
              </motion.button>
            ))}
            {jobsList.length === 0 && (
              <div className="py-8 text-smoke text-sm">
                No roles listed yet — check back soon.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Work Culture */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        whileInView={{ opacity: 1, scaleX: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-white/[0.15] origin-center"
      />
      <section className="py-20">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-4 flex items-center gap-3"
          >
            <span className="w-5 h-px bg-white/50" /> Work Culture
          </motion.div>
          <motion.h2
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.72, delay: 0.08, ease: EASE_OUT_EXPO }}
            className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] mb-5 text-white"
          >
            How we work.
          </motion.h2>
          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.72, delay: 0.16, ease: EASE_OUT_EXPO }}
            className="text-smoke text-base md:text-lg leading-relaxed max-w-3xl mb-14"
          >
            At AINTRIX, we believe great work comes from curious minds, meaningful collaboration,
            and the freedom to explore. We value people who think deeply, take ownership, and build
            with purpose.
          </motion.p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {cultureCards.map((card, i) => {
              const delay = i * 0.09;
              return (
                <motion.div
                  key={card.num}
                  initial={prefersReduced ? false : { opacity: 0, y: 26, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={viewportCfg}
                  transition={{ duration: 0.75, delay, ease: EASE_OUT_EXPO }}
                  className="h-full hover:-translate-y-1 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <TiltCard
                    maxTilt={5}
                    className="glass-panel rounded-2xl p-7 md:p-8 min-h-[290px] flex flex-col justify-between group hover:border-white/40 hover:shadow-[0_22px_50px_rgba(0,0,0,0.75),0_0_24px_rgba(255,255,255,0.06)] transition-all duration-500"
                  >
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div>
                      <div className="flex justify-between items-center mb-8">
                        <card.Icon
                          size={18}
                          className="text-white/90 group-hover:text-white group-hover:scale-110 transition-all duration-500"
                        />
                        <span className="text-xs font-mono text-muted group-hover:text-white transition-colors duration-300 tracking-widest">
                          {card.num}
                        </span>
                      </div>
                      <h3 className="text-xs font-mono text-white uppercase tracking-[0.2em] mb-3.5 font-semibold">
                        {card.title}
                      </h3>
                      <p className="text-smoke text-[14px] leading-relaxed group-hover:text-white/90 transition-colors duration-300">
                        {card.text}
                      </p>
                    </div>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.8, delay: 0.12, ease: EASE_OUT_EXPO }}
            className="mt-16 text-center"
          >
            <h3 className="font-display text-2xl md:text-4xl tracking-crush leading-[0.98] mb-3 text-white">
              Different minds. One direction.
            </h3>
            <p className="text-smoke text-base md:text-lg leading-relaxed max-w-2xl mx-auto">
              We bring together engineers, researchers, designers, and creators to build ideas that
              matter.
            </p>
          </motion.div>
        </div>
      </section>

      <AnimatePresence>
        {activeJob && <JobDrawer job={activeJob} onClose={() => setActiveJob(null)} />}
      </AnimatePresence>
    </div>
  );
}

function JobDrawer({ job, onClose }) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
    reset,
  } = useForm({ defaultValues: { position: job.title } });
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const { data } = await api.post("/uploads/resume", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResumeUrl(data.url);
      setResumeName(file.name);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values) => {
    setError("");
    try {
      await api.post("/career-applications", {
        ...values,
        position: job.title,
        resume_url: resumeUrl,
      });
      setSubmitted(true);
      reset();
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  const reqs = Array.isArray(job.requirements) ? job.requirements : [];

  return (
    <motion.aside
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-y-0 right-0 z-[110] w-full md:w-[680px] bg-[#0a0a0a]/95 backdrop-blur-2xl border-l border-white/[0.15] overflow-y-auto"
      data-testid="job-drawer"
    >
      <div className="p-8 md:p-10">
        <div className="flex items-center justify-between mb-6">
          <div className="text-xs font-mono uppercase tracking-[0.24em] text-smoke">
            {job.department} · {job.location}
          </div>
          <button
            onClick={onClose}
            data-testid="job-drawer-close"
            className="text-white hover:text-smoke transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        <h2 className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] mb-5 text-white">
          {job.title}
        </h2>
        <div className="flex flex-wrap gap-3 mb-7">
          <span className="px-3.5 py-1.5 rounded-full border border-white/15 bg-[#171717] text-xs font-mono uppercase tracking-[0.2em]">
            {job.type}
          </span>
          <span className="px-3.5 py-1.5 rounded-full border border-white/15 bg-[#171717] text-xs font-mono uppercase tracking-[0.2em]">
            {job.location}
          </span>
        </div>

        <p className="text-smoke text-[15px] leading-relaxed mb-8">{job.description}</p>

        <div className="text-xs font-mono uppercase tracking-[0.24em] text-smoke mb-4">
          Requirements
        </div>
        <ul className="space-y-2 mb-8">
          {reqs.map((r, i) => (
            <li key={i} className="text-[15px] flex gap-3 text-white/90">
              <span className="text-muted">—</span>
              {r}
            </li>
          ))}
        </ul>

        <div className="h-px bg-white/[0.12] my-8" />

        {submitted ? (
          <div className="glass-panel rounded-2xl p-8" data-testid="job-apply-success">
            <Check className="mb-5 text-white" />
            <div className="font-display text-2xl tracking-tight2 mb-3 text-white">
              Application submitted.
            </div>
            <div className="text-smoke">Thanks — our team will review and respond soon.</div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
            data-testid="job-apply-form"
          >
            <input
              {...register("full_name", { required: true })}
              className="editorial-input rounded-lg"
              placeholder="Full name"
              data-testid="career-fullname"
            />
            <input
              {...register("email", { required: true })}
              type="email"
              className="editorial-input rounded-lg"
              placeholder="Email"
              data-testid="career-email"
            />
            <input
              {...register("phone")}
              className="editorial-input rounded-lg"
              placeholder="Phone"
              data-testid="career-phone"
            />
            <input
              {...register("linkedin")}
              className="editorial-input rounded-lg"
              placeholder="LinkedIn"
              data-testid="career-linkedin"
            />
            <input
              {...register("experience_years")}
              className="editorial-input rounded-lg"
              placeholder="Years of experience"
              data-testid="career-experience"
            />
            <input
              readOnly
              value={job.title}
              className="editorial-input rounded-lg"
              data-testid="career-position"
            />
            <textarea
              {...register("cover", { required: true })}
              className="editorial-textarea rounded-xl md:col-span-2"
              placeholder="Why this role? What have you built?"
              data-testid="career-cover"
            />
            <div className="md:col-span-2">
              <label className="group flex items-center gap-4 border border-dashed border-white/25 rounded-xl p-5 cursor-pointer hover:border-white/70 hover:bg-white/[0.04] transition-all duration-300">
                <Upload size={18} className="text-white transition-transform duration-300 group-hover:-translate-y-0.5" />
                <div className="flex-1">
                  <div className="text-sm text-white">
                    {resumeName || "Upload resume (PDF, DOC, DOCX)"}
                  </div>
                </div>
                <input
                  type="file"
                  className="hidden"
                  onChange={onFile}
                  accept=".pdf,.doc,.docx"
                  data-testid="career-resume"
                />
                {uploading && <span className="text-smoke text-xs">Uploading…</span>}
                {resumeUrl && <Check size={16} className="text-white" />}
              </label>
            </div>
            {error && <div className="md:col-span-2 text-red-400 text-sm">{error}</div>}
            <div className="md:col-span-2 pt-4">
              <MagneticButton
                type="submit"
                disabled={isSubmitting}
                className="btn-futuristic px-8 py-3.5 rounded-full text-sm font-medium disabled:opacity-50"
                data-testid="career-submit"
              >
                {isSubmitting ? "Submitting…" : "Submit application"}
              </MagneticButton>
            </div>
          </form>
        )}
      </div>
    </motion.aside>
  );
}
