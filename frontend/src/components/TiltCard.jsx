import React, { useRef, useState } from "react";

/**
 * TiltCard — interactive 3D-tilt container with subtle monochrome white/silver
 * border spotlight and smooth spring return.
 */
export default function TiltCard({
  children,
  className = "",
  maxTilt = 5,
  glowColor = "rgba(255, 255, 255, 0.12)",
  ...rest
}) {
  const cardRef = useRef(null);
  const [coords, setCoords] = useState({ x: 50, y: 50, active: false });

  const onMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;
    el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(0)`;
    setCoords({ x: px * 100, y: py * 100, active: true });
  };

  const onLeave = () => {
    const el = cardRef.current;
    if (el) {
      el.style.transform = "perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0)";
    }
    setCoords((c) => ({ ...c, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`relative transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${className}`}
      {...rest}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-500"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(380px circle at ${coords.x}% ${coords.y}%, ${glowColor}, transparent 65%)`,
        }}
      />
      {children}
    </div>
  );
}
