import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ArrowUpRight } from "lucide-react";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/ecosystem", label: "Ecosystem" },
  { to: "/research", label: "Research" },
  { to: "/internships", label: "Internships" },
  { to: "/careers", label: "Careers" },
  { to: "/news", label: "News" },
  { to: "/contact", label: "Contact" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        data-testid="site-nav"
        className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          scrolled
            ? "backdrop-blur-xl bg-[#050505]/85 border-b border-white/[0.15] shadow-[0_10px_40px_rgba(0,0,0,0.65)]"
            : "bg-gradient-to-b from-[#050505]/85 to-transparent"
        }`}
      >
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 h-[72px] flex items-center justify-between">
          {/* Brand */}
          <Link
            to="/"
            data-testid="brand-logo"
            className="group flex items-center gap-3 font-display text-xl md:text-2xl tracking-crush text-white"
          >
            <span className="relative flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-white/[0.04] overflow-hidden">
              <span className="h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.75)] group-hover:scale-125 transition-transform duration-300" />
            </span>
            <span>
              AINTRIX<span className="text-smoke">®</span>
            </span>
          </Link>

          {/* Desktop nav with smooth monochrome active indicator */}
          <nav className="hidden lg:flex items-center gap-1.5 px-2 py-1.5 rounded-full border border-white/[0.12] bg-[#0a0a0a]/75 backdrop-blur-md">
            {LINKS.slice(1).map((l) => {
              const active = pathname === l.to || (l.to !== "/" && pathname.startsWith(l.to + "/"));
              return (
                <NavLink
                  key={l.to}
                  to={l.to}
                  data-testid={`nav-${l.label.toLowerCase()}`}
                  className={`relative px-4 py-1.5 rounded-full text-[12px] tracking-[0.12em] uppercase font-medium transition-colors duration-300 ${
                    active ? "text-black" : "text-smoke hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-white"
                    />
                  )}
                  <span className="relative z-10">{l.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-4">
            <Link
              to="/contact"
              data-testid="nav-cta"
              className="hidden md:inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] font-medium px-5 py-2.5 rounded-full border border-white/25 bg-transparent text-white hover:bg-white hover:text-black transition-all duration-300"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              Get in touch
              <ArrowUpRight size={13} />
            </Link>
            <button
              data-testid="nav-menu-toggle"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/20 bg-[#111111] text-white"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.aside
            key="mobile-menu"
            data-testid="mobile-menu"
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-[99] bg-[#050505]/96 flex flex-col justify-between pt-28 pb-12 px-8 overflow-y-auto"
          >
            <nav className="flex flex-col gap-3">
              {LINKS.map((l, i) => (
                <motion.div
                  key={l.to}
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.05 + i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                >
                  <NavLink
                    to={l.to}
                    className={({ isActive }) =>
                      `flex items-baseline justify-between py-2.5 border-b border-white/[0.1] font-display text-3xl sm:text-4xl tracking-crush ${
                        isActive ? "text-white" : "text-muted hover:text-white"
                      }`
                    }
                  >
                    <span>{l.label}</span>
                    <span className="font-mono text-xs text-muted">0{i + 1}</span>
                  </NavLink>
                </motion.div>
              ))}
            </nav>

            <div className="pt-8 text-xs font-mono uppercase tracking-[0.25em] text-smoke flex items-center justify-between">
              <span>AINTRIX Global</span>
              <span className="text-white">Chennai · Global</span>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
