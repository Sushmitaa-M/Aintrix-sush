import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Upload, Check } from "lucide-react";
import PageHero from "../components/PageHero";
import MagneticButton from "../components/MagneticButton";
import InternshipBenefits from "../components/InternshipBenefits";
import { api, formatApiError } from "../lib/api";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

const FAQ = [
  {
    q: "Who can apply for an AINTRIX internship?",
    a: "Students in their pre-final or final year of undergraduate / postgraduate programs across engineering, design, business, and pure sciences. We hire for range as much as we hire for depth.",
  },
  {
    q: "Is the internship paid?",
    a: "Yes. All AINTRIX internships are paid. Compensation depends on program length, seniority, and location.",
  },
  {
    q: "What is the duration?",
    a: "Standard programs are 12 weeks. Selected candidates may extend to 6-month deep-work engagements or full-time offers.",
  },
  {
    q: "Do you offer certificates and recommendation letters?",
    a: "Yes. On successful program completion, interns receive an AINTRIX certificate and personalized recommendation from their mentor.",
  },
  {
    q: "Which divisions accept interns?",
    a: "All eight divisions accept interns, though intake varies by season and current research priorities.",
  },
];

export default function Internships() {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
    reset,
  } = useForm();
  const [openFaq, setOpenFaq] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [resumeName, setResumeName] = useState("");
  const prefersReduced = useReducedMotion();
  const viewportCfg = { once: true, amount: 0.16 };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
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
      await api.post("/internships", { ...values, resume_url: resumeUrl });
      setSubmitted(true);
      reset();
      setResumeUrl("");
      setResumeName("");
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  return (
    <div className="pt-28">
      <PageHero
        eyebrow="Internships"
        title="Learn. Build. Innovate."
        titleTestId="internships-title"
        subtitle="Build your career before graduation. Work on real research and product problems across our eight divisions, mentored by senior engineers, designers, and researchers."
        indexLabel="12-Week Cohort"
      />

      <InternshipBenefits />

      {/* FAQ */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        whileInView={{ opacity: 1, scaleX: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-white/[0.15] origin-center"
      />
      <section className="py-20" data-testid="internship-faq">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 grid grid-cols-1 md:grid-cols-12 gap-10">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.72, ease: EASE_OUT_EXPO }}
            className="md:col-span-4"
          >
            <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-5 flex items-center gap-3">
              <span className="w-5 h-px bg-white/50" /> FAQ
            </div>
            <h2 className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] text-white">
              Questions we hear.
            </h2>
          </motion.div>
          <div className="md:col-span-8">
            {FAQ.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <motion.button
                  key={item.q}
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : i)}
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewportCfg}
                  transition={{ duration: 0.6, delay: i * 0.06, ease: EASE_OUT_EXPO }}
                  className="w-full text-left border-t border-white/[0.12] py-5 group hover:bg-white/[0.03] hover:border-white/25 px-2 transition-all duration-300"
                  data-testid={`faq-toggle-${i}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="font-display text-lg md:text-xl tracking-tight2 pr-6 text-white/95 group-hover:text-white transition-colors duration-300">
                      {item.q}
                    </div>
                    <div
                      className={`text-white text-xl font-mono transition-transform duration-300 ${
                        isOpen ? "rotate-180" : "group-hover:scale-110"
                      }`}
                    >
                      {isOpen ? "−" : "+"}
                    </div>
                  </div>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3 text-smoke text-sm md:text-[15px] leading-relaxed">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Application form */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scaleX: 0.92 }}
        whileInView={{ opacity: 1, scaleX: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
        className="w-full h-px bg-white/[0.15] origin-center"
      />
      <section
        className="py-20"
        id="apply"
        data-testid="internship-form-section"
      >
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 grid grid-cols-1 md:grid-cols-12 gap-10">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.72, ease: EASE_OUT_EXPO }}
            className="md:col-span-4"
          >
            <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-5 flex items-center gap-3">
              <span className="w-5 h-px bg-white/50" /> Apply
            </div>
            <h2 className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] text-white">
              Tell us about yourself.
            </h2>
            <p className="mt-5 text-smoke text-sm md:text-[15px] leading-relaxed">
              We read every application. Expect a reply within 10 business days.
            </p>
          </motion.div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportCfg}
            transition={{ duration: 0.8, delay: 0.08, ease: EASE_OUT_EXPO }}
            className="md:col-span-8 glass-panel rounded-2xl p-6 md:p-9 relative overflow-hidden"
          >
            {submitted ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4"
                data-testid="internship-success"
              >
                <Check className="mb-5 text-white" />
                <div className="font-display text-2xl md:text-3xl tracking-tight2 mb-3 text-white">
                  Application received.
                </div>
                <div className="text-smoke">
                  We'll be in touch soon. Meanwhile, explore our research.
                </div>
              </motion.div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
                data-testid="internship-form"
              >
                <input
                  {...register("full_name", { required: true })}
                  className="editorial-input rounded-lg"
                  placeholder="Full name"
                  data-testid="input-fullname"
                />
                <input
                  {...register("email", { required: true })}
                  className="editorial-input rounded-lg"
                  placeholder="Email"
                  type="email"
                  data-testid="input-email"
                />
                <input
                  {...register("phone")}
                  className="editorial-input rounded-lg"
                  placeholder="Phone"
                  data-testid="input-phone"
                />
                <input
                  {...register("university", { required: true })}
                  className="editorial-input rounded-lg"
                  placeholder="University"
                  data-testid="input-university"
                />
                <input
                  {...register("program", { required: true })}
                  className="editorial-input rounded-lg"
                  placeholder="Program / Major"
                  data-testid="input-program"
                />
                <input
                  {...register("year", { required: true })}
                  className="editorial-input rounded-lg"
                  placeholder="Year of study"
                  data-testid="input-year"
                />
                <input
                  {...register("interest", { required: true })}
                  className="editorial-input rounded-lg md:col-span-2"
                  placeholder="Division / area of interest"
                  data-testid="input-interest"
                />
                <input
                  {...register("portfolio")}
                  className="editorial-input rounded-lg md:col-span-2"
                  placeholder="Portfolio / GitHub / LinkedIn (optional)"
                  data-testid="input-portfolio"
                />
                <textarea
                  {...register("cover", { required: true })}
                  className="editorial-textarea rounded-xl md:col-span-2"
                  placeholder="A short cover note — why AINTRIX, what you want to build"
                  data-testid="input-cover"
                />

                <div className="md:col-span-2">
                  <label className="group flex items-center gap-4 border border-dashed border-white/25 rounded-xl p-5 cursor-pointer hover:border-white/70 hover:bg-white/[0.04] transition-all duration-300 bg-white/[0.02]">
                    <Upload size={18} className="text-white transition-transform duration-300 group-hover:-translate-y-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-white">
                        {resumeName || "Upload resume (PDF, DOC, DOCX)"}
                      </div>
                      <div className="text-xs text-muted mt-1">Optional but recommended</div>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      onChange={onFile}
                      accept=".pdf,.doc,.docx"
                      data-testid="input-resume"
                    />
                    {uploading && <span className="text-smoke text-xs">Uploading…</span>}
                    {resumeUrl && <Check size={16} className="text-white" />}
                  </label>
                </div>

                {error && (
                  <div className="md:col-span-2 text-red-400 text-sm" data-testid="form-error">
                    {error}
                  </div>
                )}

                <div className="md:col-span-2 flex flex-wrap items-center gap-6 pt-2">
                  <MagneticButton
                    type="submit"
                    disabled={isSubmitting}
                    data-testid="internship-submit"
                    className="btn-futuristic px-8 py-3.5 rounded-full text-sm font-medium disabled:opacity-50"
                  >
                    {isSubmitting ? "Submitting…" : "Submit application"}
                  </MagneticButton>
                  <div className="text-[11px] font-mono text-muted uppercase tracking-[0.24em]">
                    All fields honest.
                  </div>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
}
