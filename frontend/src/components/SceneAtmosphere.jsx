import React, { useRef, useEffect } from "react";
import { useScrollSignal } from "../store/scrollStore";

/**
 * SceneAtmosphere — fixed monochrome atmospheric layers behind everything.
 * Deep #050505 void with subtle white/silver radial depth, architectural grid,
 * and scroll-linked vignette.
 */
export default function SceneAtmosphere() {
  const orbPrimary = useRef(null);
  const orbSecondary = useRef(null);
  const gridRef = useRef(null);
  const vignetteRef = useRef(null);

  useEffect(() => {
    const apply = (progress) => {
      const p = Math.max(0, Math.min(1, progress));
      if (orbPrimary.current) {
        orbPrimary.current.style.transform = `translate3d(${-12 + p * 34}vw, ${-14 + p * 26}vh, 0) scale(${1 + p * 0.3})`;
        orbPrimary.current.style.opacity = String(0.45 - p * 0.1);
      }
      if (orbSecondary.current) {
        orbSecondary.current.style.transform = `translate3d(${22 - p * 40}vw, ${16 - p * 30}vh, 0) scale(${0.9 + p * 0.42})`;
        orbSecondary.current.style.opacity = String(0.3 + p * 0.2);
      }
      if (gridRef.current) {
        gridRef.current.style.opacity = String(0.04 + p * 0.04);
        gridRef.current.style.transform = `translate3d(0, ${-p * 36}px, 0)`;
      }
      if (vignetteRef.current) {
        vignetteRef.current.style.background = `radial-gradient(ellipse at ${55 - p * 10}% ${28 + p * 44}%, transparent 0%, rgba(5, 5, 5, 0.52) 66%, #050505 100%)`;
      }
    };

    apply(useScrollSignal.getState().progress);
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const unsub = useScrollSignal.subscribe((s) => apply(s.progress));
    return () => unsub();
  }, []);

  return (
    <div className="fixed inset-0 z-[1] pointer-events-none overflow-hidden" data-testid="scene-atmosphere">
      {/* Subtle silver atmospheric glow */}
      <div
        ref={orbPrimary}
        className="absolute w-[64vw] h-[64vw] rounded-full"
        style={{
          left: "-8vw",
          top: "-18vh",
          background:
            "radial-gradient(circle, rgba(255,255,255,0.07) 0%, rgba(176,176,176,0.025) 42%, transparent 68%)",
        }}
      />

      {/* Secondary soft white/gray depth */}
      <div
        ref={orbSecondary}
        className="absolute w-[56vw] h-[56vw] rounded-full"
        style={{
          right: "-12vw",
          bottom: "-14vh",
          background:
            "radial-gradient(circle, rgba(255,255,255,0.055) 0%, rgba(140,140,140,0.02) 42%, transparent 68%)",
        }}
      />

      {/* Architectural coordinate grid */}
      <div
        ref={gridRef}
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)",
          backgroundSize: "96px 96px",
          maskImage: "radial-gradient(ellipse at 50% 45%, black 20%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 45%, black 20%, transparent 80%)",
        }}
      />

      {/* Scroll-linked vignette */}
      <div ref={vignetteRef} className="absolute inset-0" />
    </div>
  );
}
