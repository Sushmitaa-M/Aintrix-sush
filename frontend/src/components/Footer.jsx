import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export default function Footer() {
  return (
    <footer
      className="relative border-t border-white/[0.15] bg-gradient-to-b from-transparent to-[#0a0a0a] mt-20 md:mt-28"
      data-testid="site-footer"
    >
      <div className="max-w-[1600px] mx-auto px-6 md:px-10 py-14 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16">
          <div className="md:col-span-5">
            <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.28em] text-smoke mb-4">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              AINTRIX Global Private Limited
            </div>
            <div className="font-display text-4xl md:text-6xl tracking-crush leading-[0.92] text-white">
              Engineering
              <br />
              <span className="italic font-light text-gradient-neural">tomorrow.</span>
            </div>
            <p className="mt-6 text-smoke max-w-md text-[14px] leading-relaxed">
              AINTRIX Global Private Limited — building intelligent technologies, creative
              infrastructure, and sustainable businesses across eight industries.
            </p>
          </div>

          <div className="md:col-span-2">
            <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-muted mb-5">Company</div>
            <ul className="space-y-3 text-[14px]">
              <li><Link to="/about" className="text-white/90 hover:text-white transition-colors">About</Link></li>
              <li><Link to="/ecosystem" className="text-white/90 hover:text-white transition-colors">Ecosystem</Link></li>
              <li><Link to="/research" className="text-white/90 hover:text-white transition-colors">Research</Link></li>
              <li><Link to="/news" className="text-white/90 hover:text-white transition-colors">News</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-muted mb-5">Careers</div>
            <ul className="space-y-3 text-[14px]">
              <li><Link to="/careers" className="text-white/90 hover:text-white transition-colors">Open Roles</Link></li>
              <li><Link to="/internships" className="text-white/90 hover:text-white transition-colors">Internships</Link></li>
              <li><Link to="/contact" className="text-white/90 hover:text-white transition-colors">Contact</Link></li>
              <li>
                <a
                  href="https://www.ryzeworks.tech"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-white/90 hover:text-white transition-colors"
                >
                  Ryzeworks <ArrowUpRight size={12} />
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-muted mb-5">Contact</div>
            <ul className="space-y-3 text-[14px]">
              <li className="text-white">greetings@aintrixglobal.in</li>
              <li className="text-smoke">Chennai, Tamil Nadu</li>
              <li className="text-muted">India</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-white/[0.15] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted">
            © {new Date().getFullYear()} AINTRIX Global Private Limited — All Rights Reserved
          </div>
          <div className="flex items-center gap-6 text-[11px] font-mono uppercase tracking-[0.2em] text-muted">
            <a href="#top" className="hover:text-white transition-colors">Privacy</a>
            <a href="#top" className="hover:text-white transition-colors">Terms</a>
            <Link to="/admin/login" data-testid="footer-admin-link" className="hover:text-white transition-colors">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
