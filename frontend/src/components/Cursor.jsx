import React, { useEffect, useRef, useState } from "react";

/**
 * Contextual cursor — supports modes via `data-cursor` attribute:
 *   default | hover | drag | read | explore | button | image | scene
 * Includes a subtle ambient aura that tracks the pointer alongside
 * real-time particle repulsion in PersistentScene.
 */
export default function Cursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const auraRef = useRef(null);
  const labelRef = useRef(null);
  const pos = useRef({ x: -100, y: -100 });
  const target = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const auraPos = useRef({ x: -100, y: -100 });
  const raf = useRef(0);
  const [mode, setMode] = useState("default");
  const [label, setLabel] = useState("");

  useEffect(() => {
    const onMove = (e) => {
      target.current.x = e.clientX;
      target.current.y = e.clientY;
    };

    const overHandler = (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      const el =
        t.closest("[data-cursor]") ||
        t.closest("a") ||
        t.closest("button") ||
        t.closest("input, textarea");

      if (!el) {
        setMode("default");
        setLabel("");
        return;
      }
      const m = el.getAttribute("data-cursor");
      if (m) {
        setMode(m);
      } else if (el.tagName === "A" || el.tagName === "BUTTON") {
        setMode("button");
      } else if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        setMode("read");
      } else {
        setMode("hover");
      }
      const l = el.getAttribute("data-cursor-label");
      setLabel(l || "");
    };

    const tick = () => {
      pos.current.x += (target.current.x - pos.current.x) * 0.58;
      pos.current.y += (target.current.y - pos.current.y) * 0.58;
      ringPos.current.x += (target.current.x - ringPos.current.x) * 0.18;
      ringPos.current.y += (target.current.y - ringPos.current.y) * 0.18;
      auraPos.current.x += (target.current.x - auraPos.current.x) * 0.08;
      auraPos.current.y += (target.current.y - auraPos.current.y) * 0.08;

      if (dotRef.current)
        dotRef.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0) translate(-50%,-50%)`;
      if (ringRef.current)
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0) translate(-50%,-50%)`;
      if (auraRef.current)
        auraRef.current.style.transform = `translate3d(${auraPos.current.x}px, ${auraPos.current.y}px, 0) translate(-50%,-50%)`;
      if (labelRef.current)
        labelRef.current.style.transform = `translate3d(${ringPos.current.x + 28}px, ${ringPos.current.y + 28}px, 0)`;

      raf.current = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", overHandler);
    raf.current = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", overHandler);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  return (
    <>
      <div ref={auraRef} className="cursor-aura" aria-hidden="true" />
      <div
        ref={dotRef}
        className={`cursor-dot mode-${mode}`}
        data-testid="custom-cursor-dot"
      />
      <div
        ref={ringRef}
        className={`cursor-ring mode-${mode}`}
        data-testid="custom-cursor-ring"
      >
        <span className="cursor-inner" />
      </div>
      {label && (
        <div
          ref={labelRef}
          className="cursor-label"
          data-testid="cursor-label"
        >
          {label}
        </div>
      )}
    </>
  );
}
