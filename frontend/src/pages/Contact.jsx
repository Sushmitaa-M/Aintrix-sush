import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { Check, Download, Mail, MapPin, Phone } from "lucide-react";
import PageHero from "../components/PageHero";
import MagneticButton from "../components/MagneticButton";
import TiltCard from "../components/TiltCard";
import { api, formatApiError, API_BASE } from "../lib/api";

export default function Contact() {
  const contact = useForm();
  const investor = useForm();
  const [contactDone, setContactDone] = useState(false);
  const [investorDone, setInvestorDone] = useState(false);
  const [contactErr, setContactErr] = useState("");
  const [investorErr, setInvestorErr] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");

  const submitContact = async (v) => {
    setContactErr("");
    try {
      await api.post("/contacts", v);
      setContactDone(true);
      contact.reset();
    } catch (err) {
      setContactErr(formatApiError(err));
    }
  };

  const submitInvestor = async (v) => {
    setInvestorErr("");
    try {
      const { data } = await api.post("/investor-leads", v);
      const url = `${API_BASE}${data.download_url.replace("/api", "")}`;
      setDownloadUrl(url);
      setInvestorDone(true);
      const a = document.createElement("a");
      a.href = url;
      a.setAttribute("download", "AINTRIX_Investor_Deck.pdf");
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      setInvestorErr(formatApiError(err));
    }
  };

  return (
    <div className="pt-28">
      <PageHero
        eyebrow="Contact"
        title="Let's build the future together."
        titleTestId="contact-title"
        indexLabel="Global Inquiries"
      />

      {/* Info + Form */}
      <section className="border-t border-white/[0.15] py-20">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12">
          {/* Info */}
          <div className="md:col-span-5">
            <TiltCard
              maxTilt={4}
              className="glass-panel rounded-2xl p-8 md:p-9 h-full hover:border-white/40 transition-colors duration-500"
            >
              <div className="relative z-10">
                <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-7 flex items-center gap-3">
                  <span className="w-5 h-px bg-white/50" /> Reach us
                </div>
                <div className="space-y-7">
                  <div className="border-t border-white/[0.12] pt-5">
                    <div className="text-xs font-mono uppercase tracking-[0.22em] text-muted mb-2 flex items-center gap-2">
                      <Mail size={12} className="text-white" /> Email
                    </div>
                    <div className="font-display text-xl md:text-2xl tracking-tight2 text-white">
                      greetings@aintrixglobal.in
                    </div>
                  </div>
                  <div className="border-t border-white/[0.12] pt-5">
                    <div className="text-xs font-mono uppercase tracking-[0.22em] text-muted mb-2 flex items-center gap-2">
                      <Phone size={12} className="text-white" /> Phone
                    </div>
                    <div className="font-display text-xl md:text-2xl tracking-tight2 text-white">
                      +91 · By appointment
                    </div>
                  </div>
                  <div className="border-t border-white/[0.12] pt-5">
                    <div className="text-xs font-mono uppercase tracking-[0.22em] text-muted mb-2 flex items-center gap-2">
                      <MapPin size={12} className="text-white" /> Offices
                    </div>
                    <div className="font-display text-xl md:text-2xl tracking-tight2 text-white">
                      Chennai · Mylapore
                    </div>
                    <div className="text-smoke text-sm mt-1">India</div>
                  </div>
                </div>
              </div>
            </TiltCard>
          </div>

          {/* Contact form */}
          <div className="md:col-span-7">
            <div className="glass-panel rounded-2xl p-8 md:p-9">
              <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-7 flex items-center gap-3">
                <span className="w-5 h-px bg-white/50" /> Send a message
              </div>
              {contactDone ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-4"
                  data-testid="contact-success"
                >
                  <Check className="mb-5 text-white" />
                  <div className="font-display text-2xl tracking-tight2 mb-2 text-white">
                    Message received.
                  </div>
                  <div className="text-smoke">We'll be in touch shortly.</div>
                </motion.div>
              ) : (
                <form
                  onSubmit={contact.handleSubmit(submitContact)}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                  data-testid="contact-form"
                >
                  <input
                    {...contact.register("name", { required: true })}
                    className="editorial-input rounded-lg"
                    placeholder="Name"
                    data-testid="contact-name"
                  />
                  <input
                    {...contact.register("email", { required: true })}
                    type="email"
                    className="editorial-input rounded-lg"
                    placeholder="Email"
                    data-testid="contact-email"
                  />
                  <input
                    {...contact.register("company")}
                    className="editorial-input rounded-lg"
                    placeholder="Company (optional)"
                    data-testid="contact-company"
                  />
                  <input
                    {...contact.register("subject")}
                    className="editorial-input rounded-lg"
                    placeholder="Subject"
                    data-testid="contact-subject"
                  />
                  <textarea
                    {...contact.register("message", { required: true })}
                    className="editorial-textarea rounded-xl md:col-span-2"
                    placeholder="Your message"
                    data-testid="contact-message"
                  />
                  {contactErr && (
                    <div className="md:col-span-2 text-red-400 text-sm">{contactErr}</div>
                  )}
                  <div className="md:col-span-2 flex items-center gap-6 pt-2">
                    <MagneticButton
                      type="submit"
                      disabled={contact.formState.isSubmitting}
                      className="btn-futuristic px-8 py-3.5 rounded-full text-sm font-medium disabled:opacity-50"
                      data-testid="contact-submit"
                    >
                      {contact.formState.isSubmitting ? "Sending…" : "Send message"}
                    </MagneticButton>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Investor deck gate */}
      <section className="border-t border-white/[0.15] py-20" data-testid="investor-section">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-14">
          <div className="md:col-span-5">
            <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-5 flex items-center gap-3">
              <span className="w-5 h-px bg-white/50" /> Investor Overview
            </div>
            <h2 className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] text-white">
              Request our investor deck.
            </h2>
            <p className="mt-5 text-smoke text-base md:text-lg leading-relaxed max-w-md">
              Confidential document detailing AINTRIX's vision, ecosystem strategy, and long-horizon
              roadmap. Share your details and we'll deliver the deck to you.
            </p>
          </div>
          <div className="md:col-span-7 glass-panel rounded-2xl p-8 md:p-9">
            {investorDone ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-2"
                data-testid="investor-success"
              >
                <Check className="mb-5 text-white" />
                <div className="font-display text-2xl tracking-tight2 mb-2 text-white">
                  Deck downloading.
                </div>
                <div className="text-smoke mb-6">
                  If your download didn't start, click below.
                </div>
                <a
                  href={downloadUrl}
                  download
                  className="inline-flex items-center gap-2 border border-white/25 px-6 py-3 rounded-full text-sm text-white hover:bg-white hover:text-[#050505] transition-colors duration-300"
                  data-testid="investor-download-again"
                >
                  <Download size={14} /> Download deck
                </a>
              </motion.div>
            ) : (
              <form
                onSubmit={investor.handleSubmit(submitInvestor)}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
                data-testid="investor-form"
              >
                <input
                  {...investor.register("name", { required: true })}
                  className="editorial-input rounded-lg"
                  placeholder="Full name"
                  data-testid="investor-name"
                />
                <input
                  {...investor.register("email", { required: true })}
                  type="email"
                  className="editorial-input rounded-lg"
                  placeholder="Email"
                  data-testid="investor-email"
                />
                <input
                  {...investor.register("company")}
                  className="editorial-input rounded-lg"
                  placeholder="Fund / Company"
                  data-testid="investor-company"
                />
                <input
                  {...investor.register("role")}
                  className="editorial-input rounded-lg"
                  placeholder="Role"
                  data-testid="investor-role"
                />
                {investorErr && (
                  <div className="md:col-span-2 text-red-400 text-sm">{investorErr}</div>
                )}
                <div className="md:col-span-2 flex flex-wrap items-center gap-6 pt-2">
                  <MagneticButton
                    type="submit"
                    disabled={investor.formState.isSubmitting}
                    className="btn-futuristic px-8 py-3.5 rounded-full text-sm font-medium disabled:opacity-50"
                    data-testid="investor-submit"
                  >
                    <Download size={14} className="mr-1" />
                    {investor.formState.isSubmitting ? "Preparing…" : "Enter email · Download deck"}
                  </MagneticButton>
                  <div className="text-[11px] font-mono text-muted uppercase tracking-[0.24em]">
                    Confidential document
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
