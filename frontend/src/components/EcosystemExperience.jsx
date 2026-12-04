import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, ArrowDown } from "lucide-react";

import { DIVISIONS } from "../lib/content";
import {
  computeImagePlaneSize,
  createParticleMetadata,
  createScatteredParticles,
  loadHtmlImage,
  sampleImageToParticles,
} from "../lib/imageParticleSampler";
import { useScrollSignal } from "../store/scrollStore";

gsap.registerPlugin(ScrollTrigger);

function lerp(a, b, t) {
  return a + (b - a) * t;
}
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

const OUTRO_SPAN = 0.35;

/**
 * Compute scroll morphing state across stages 0..totalDivisions (and tight embedded outro dissolve).
 * Returns blend weights, scatter factor, two-layer image reveal amounts, hud fade, and exit envelope
 * so scrolling forward/backward is tight and seamless at every boundary.
 */
function computeMaterializationState(p, totalDivisions, hasOutro = false) {
  const outroSpan = hasOutro ? OUTRO_SPAN : 0;
  const totalSegments = totalDivisions + outroSpan;
  const scaled = clamp01(p) * totalSegments;
  const seg = Math.min(totalDivisions - 1, Math.floor(scaled));
  const f = scaled - seg; // 0..1 within segment

  // Tight embedded outro (scaled in [totalDivisions, totalDivisions + OUTRO_SPAN]):
  // Title fades -> 08 dissolves into dispersing particles -> camera pulls back -> softens into next section
  if (hasOutro && scaled >= totalDivisions) {
    const u = clamp01((scaled - totalDivisions) / outroSpan);
    const blend =
      u <= 0.22 ? 0 : u >= 1.0 ? 1 : easeInOutCubic((u - 0.22) / 0.78);
    const scatter = Math.sin(blend * Math.PI) * 0.75;
    const revealA = 1 - smoothstep(0.14, 0.78, u);
    const hudEnv = 1 - smoothstep(0.18, 0.72, u);
    // Keep soft dispersing particles (~36% alpha) alive through unpinning so next section enters seamlessly
    const exitEnv = 1 - 0.64 * smoothstep(0.35, 1.0, u);
    const camOutroOffset = smoothstep(0.20, 1.0, u) * 1.15;

    return {
      idxA: totalDivisions,
      idxB: 0,
      blend,
      scatter,
      revealA,
      revealB: 0,
      settledStage: totalDivisions,
      textVisible: u < 0.22,
      hudEnv,
      exitEnv,
      camOutroOffset,
      divisionProgress: 1,
    };
  }

  // Segment 0 transitions slightly earlier from scattered particles into 01 (AI)
  const dissolveEnd = seg === 0 ? 0.14 : 0.44;
  const morphStart = seg === 0 ? 0.06 : 0.34;
  const morphEnd = seg === 0 ? 0.68 : 0.86;
  const revealStart = seg === 0 ? 0.46 : 0.70;
  const revealEnd = seg === 0 ? 0.82 : 0.94;

  // Particle position interpolation 0 -> 1
  let blend = 0;
  if (f <= morphStart) blend = 0;
  else if (f >= morphEnd) blend = 1;
  else blend = easeInOutCubic((f - morphStart) / (morphEnd - morphStart));

  // Dispersion peaks mid-transition while images are dissolved into particles
  const scatter = Math.sin(blend * Math.PI);

  // Layer B full-res monochrome texture reveal (0 = pure particles, 1 = resolved image)
  const revealA = seg === 0 ? 0 : 1 - smoothstep(0.24, dissolveEnd, f);
  const revealB = smoothstep(revealStart, revealEnd, f);

  // Active text stage flips cleanly near midpoint of particle travel
  const settledStage = f < (seg === 0 ? 0.38 : 0.55) ? seg : seg + 1;
  const textVisible =
    settledStage === 0
      ? f < 0.28
      : settledStage === seg
      ? f < (seg === 0 ? 0.38 : 0.38)
      : f >= (seg === 0 ? 0.46 : 0.70);

  return {
    idxA: seg,
    idxB: Math.min(totalDivisions, seg + 1),
    blend,
    scatter,
    revealA,
    revealB,
    settledStage,
    textVisible,
    hudEnv: 1,
    exitEnv: 1,
    camOutroOffset: 0,
    divisionProgress: clamp01(scaled / totalDivisions),
  };
}

// Vertex + Fragment shaders for Layer B (Full-resolution monochrome image plane with feathered blending)
const IMAGE_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const IMAGE_FRAGMENT_SHADER = `
  uniform sampler2D uTex;
  uniform float uReveal;
  uniform float uIsBrightBg;
  varying vec2 vUv;

  void main() {
    if (uReveal <= 0.002) discard;

    vec4 tex = texture2D(uTex, vUv);
    float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));

    // Controlled monochrome contrast tuning
    float mono = clamp((lum - 0.5) * 1.18 + 0.5, 0.0, 1.0);
    // Deepen blacks toward #050505
    mono = smoothstep(0.04, 0.98, mono);

    // Soft feathered boundary mask (no rectangular edges)
    float edgeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float edgeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
    float rectFeather = edgeX * edgeY;

    vec2 centered = (vUv - 0.5) * vec2(1.88, 1.92);
    float radialDist = length(centered);
    float radialFeather = 1.0 - smoothstep(0.58, 1.04, radialDist);

    float boundaryMask = rectFeather * (0.38 + 0.62 * radialFeather);

    // For bright studio photographs (e.g., Fashion), smoothly blend bright background into dark #050505
    if (uIsBrightBg > 0.5) {
      float innerFocus = 1.0 - smoothstep(0.45, 0.98, radialDist);
      boundaryMask *= (0.28 + 0.72 * innerFocus);
      // Darken outer bright margins gently toward #050505
      mono *= mix(0.25, 0.92, innerFocus);
    }

    // Luminance + radial materialization mask: bright structures emerge from particles first
    float revealSignal = mix(1.0 - radialDist * 0.55, mono, 0.42);
    float threshold = mix(1.25, -0.25, uReveal);
    float matMask = smoothstep(threshold - 0.25, threshold + 0.20, revealSignal) * uReveal;

    float alpha = clamp(boundaryMask * matMask, 0.0, 1.0);
    if (alpha <= 0.002) discard;

    // Slight atmospheric dark tint so #050505 integration feels seamless
    vec3 finalCol = mix(vec3(0.02), vec3(mono), 0.95);
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

/**
 * EcosystemExperience — Scroll-controlled two-layer image-to-particle materialization.
 * Strictly zero hover effects inside this section; progression is 100% scroll-driven.
 */
export default function EcosystemExperience({
  mode = "page", // "page" | "embedded"
  sectionId,
  testId = "ecosystem-list",
}) {
  const trackRef = useRef(null);
  const canvasRef = useRef(null);
  const stickyStageRef = useRef(null);
  const hudWrapRef = useRef(null);
  const setSignal = useScrollSignal((s) => s.set);
  const hasOutro = mode === "embedded";

  const stages = useMemo(
    () => [
      {
        key: "intro",
        n: "00",
        tag: "The Ecosystem",
        name: "Building the future across industries.",
        body: "Eight divisions. One shared discipline. AINTRIX operates as a compound organization — our research in one industry accelerates our craft in another.",
      },
      ...DIVISIONS,
    ],
    []
  );

  const [activeStage, setActiveStage] = useState(0);
  const [textShown, setTextShown] = useState(true);
  const [webglFallback, setWebglFallback] = useState(false);

  const progressRef = useRef(0);
  const activeStageRef = useRef(0);
  const textShownRef = useRef(true);
  const isVisibleRef = useRef(mode === "page");
  const entryEnvRef = useRef(mode === "page" ? 1 : 0);
  const particleEnvRef = useRef(mode === "page" ? 1 : 0);

  const prefersReduced = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Coordinated GSAP ScrollTrigger + seamless entry/exit envelope with PersistentScene
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    if (mode === "page") {
      setSignal({
        ecosystemActive: true,
        ecosystemSuppression: 1,
        ecosystemStage: 0,
        ecosystemTotal: DIVISIONS.length,
        ecosystemProgress: 0,
      });
      isVisibleRef.current = true;
      entryEnvRef.current = 1;
      particleEnvRef.current = 1;
    }

    const updateEnvelopeAndState = (p) => {
      const clampedP = clamp01(p);
      progressRef.current = clampedP;

      const stState = computeMaterializationState(clampedP, DIVISIONS.length, hasOutro);
      if (stState.settledStage !== activeStageRef.current) {
        activeStageRef.current = stState.settledStage;
        setActiveStage(stState.settledStage);
      }
      if (stState.textVisible !== textShownRef.current) {
        textShownRef.current = stState.textVisible;
        setTextShown(stState.textVisible);
      }

      if (mode === "page") {
        setSignal({
          ecosystemActive: true,
          ecosystemSuppression: 1,
          ecosystemStage: stState.settledStage,
          ecosystemTotal: DIVISIONS.length,
          ecosystemProgress: stState.divisionProgress,
        });
        return;
      }

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      let entryEnv = 1;
      let suppression = 1;

      if (rect.top > 0) {
        const entryT = clamp01(1 - rect.top / (vh * 0.92));
        entryEnv = smoothstep(0.04, 0.96, entryT);
        suppression = smoothstep(0.25, 0.85, entryT);
      }

      const postExitEnv =
        rect.bottom < vh ? smoothstep(vh * 0.04, vh * 0.98, rect.bottom) : 1;

      if (rect.top <= 0 && hasOutro) {
        suppression = clamp01(stState.exitEnv * postExitEnv);
      }
      if (rect.bottom <= vh * 0.04) {
        entryEnv = 0;
        suppression = 0;
      }

      entryEnvRef.current = entryEnv;
      const particleEnv = clamp01(entryEnv * stState.exitEnv * postExitEnv);
      const uiEnv = clamp01(entryEnv * stState.hudEnv * postExitEnv);
      particleEnvRef.current = particleEnv;

      const activeNow =
        rect.top < vh * 0.92 && rect.bottom > vh * 0.04 && particleEnv > 0.006;
      isVisibleRef.current = activeNow;

      setSignal({
        ecosystemActive: activeNow,
        ecosystemSuppression: activeNow ? suppression : 0,
        ecosystemStage: stState.settledStage,
        ecosystemTotal: DIVISIONS.length,
        ecosystemProgress: stState.divisionProgress,
      });

      if (hudWrapRef.current) {
        hudWrapRef.current.style.opacity = String(uiEnv);
      }
      if (stickyStageRef.current) {
        if (particleEnv < 0.99 || uiEnv < 0.99) {
          stickyStageRef.current.style.WebkitMaskImage =
            "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)";
          stickyStageRef.current.style.maskImage =
            "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)";
        } else {
          stickyStageRef.current.style.WebkitMaskImage = "none";
          stickyStageRef.current.style.maskImage = "none";
        }
      }
    };

    if (prefersReduced) {
      return () => setSignal({ ecosystemActive: false, ecosystemSuppression: 0 });
    }

    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.35,
      onUpdate: (self) => updateEnvelopeAndState(self.progress),
    });

    const onWindowScroll = () => {
      ScrollTrigger.update();
      updateEnvelopeAndState(st.progress || 0);
    };
    window.addEventListener("scroll", onWindowScroll, { passive: true });
    updateEnvelopeAndState(0);

    const refreshTimer = setTimeout(() => {
      ScrollTrigger.refresh();
      updateEnvelopeAndState(st.progress || 0);
    }, 160);

    return () => {
      clearTimeout(refreshTimer);
      window.removeEventListener("scroll", onWindowScroll);
      st.kill();
      setSignal({ ecosystemActive: false, ecosystemSuppression: 0 });
    };
  }, [mode, hasOutro, prefersReduced, setSignal]);

  // Persistent Three.js Two-Layer Particle Materialization Renderer
  useEffect(() => {
    if (prefersReduced) {
      setWebglFallback(true);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = window.innerWidth;
    const isMobile = width < 768;
    const isTablet = width >= 768 && width < 1100;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch (e) {
      console.warn("WebGL unavailable for Ecosystem", e);
      setWebglFallback(true);
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
    const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : "";
    const isSoftware = /swiftshader|llvmpipe|software/i.test(gpuStr);

    const pixelRatio = isSoftware ? 1 : Math.min(window.devicePixelRatio, 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);

    const camera = new THREE.PerspectiveCamera(
      44,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 4.9);

    const scene = new THREE.Scene();

    // High-density GPU particle budget (trimmed on software WebGL so headless render stays responsive)
    const count = isSoftware ? 1600 : isMobile ? 5500 : isTablet ? 8500 : 13500;
    const { scatter, sizes, seeds } = createParticleMetadata(count);
    const introCloud = createScatteredParticles(count, 20261203);

    // Stage datasets: index 0 = scattered intro, indices 1..8 = DIVISIONS
    const stageData = new Array(DIVISIONS.length + 1).fill(null);
    stageData[0] = introCloud;
    const textures = new Array(DIVISIONS.length + 1).fill(null);

    // Default 1x1 dark fallback texture until each image loads
    const fallbackTex = new THREE.DataTexture(new Uint8Array([5, 5, 5, 255]), 1, 1);
    fallbackTex.needsUpdate = true;

    // GPU Vertex-Interpolated Particle Layer (Layer A)
    const posABuf = new Float32Array(introCloud.pos);
    const posBBuf = new Float32Array(introCloud.pos);
    const briABuf = new Float32Array(introCloud.bri);
    const briBBuf = new Float32Array(introCloud.bri);

    const ptGeo = new THREE.BufferGeometry();
    const posAAttr = new THREE.BufferAttribute(posABuf, 3);
    const posBAttr = new THREE.BufferAttribute(posBBuf, 3);
    const briAAttr = new THREE.BufferAttribute(briABuf, 1);
    const briBAttr = new THREE.BufferAttribute(briBBuf, 1);

    ptGeo.setAttribute("position", posAAttr);
    ptGeo.setAttribute("aPosB", posBAttr);
    ptGeo.setAttribute("aBriA", briAAttr);
    ptGeo.setAttribute("aBriB", briBAttr);
    ptGeo.setAttribute("aScatter", new THREE.BufferAttribute(scatter, 3));
    ptGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    ptGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

    const ptMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uBlend: { value: 0 },
        uScatter: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uAlpha: { value: 0.76 },
      },
      vertexShader: `
        attribute vec3 aPosB;
        attribute float aBriA;
        attribute float aBriB;
        attribute vec3 aScatter;
        attribute float aSize;
        attribute float aSeed;

        uniform float uBlend;
        uniform float uScatter;
        uniform float uTime;
        uniform float uPixelRatio;

        varying float vBri;

        void main() {
          vec3 base = mix(position, aPosB, uBlend);

          // Swirling organic dispersion during transition between images
          float angle = uScatter * (aSeed - 0.5) * 2.2;
          float cs = cos(angle);
          float sn = sin(angle);
          vec3 disp = aScatter * uScatter * 1.6;
          vec3 rotatedDisp = vec3(
            disp.x * cs - disp.z * sn,
            disp.y,
            disp.x * sn + disp.z * cs
          );

          // Gentle ambient drift
          float t = uTime * 0.85 + aSeed * 6.28318;
          vec3 drift = vec3(
            sin(t),
            cos(t * 0.83),
            sin(t * 0.67)
          ) * (0.010 + uScatter * 0.065);

          vec3 finalPos = base + rotatedDisp + drift;
          vBri = mix(aBriA, aBriB, uBlend);

          vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
          float rawSize = aSize * uPixelRatio * (13.0 / max(1.0, -mvPosition.z));
          gl_PointSize = clamp(rawSize, 1.0, 12.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vBri;
        uniform float uAlpha;

        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.15);
          float lum = clamp(vBri, 0.16, 0.86);
          gl_FragColor = vec4(vec3(lum), glow * uAlpha * (0.45 + lum * 0.38));
        }
      `,
    });

    const points = new THREE.Points(ptGeo, ptMat);

    // Layer B — Two coplanar full-resolution monochrome image meshes (for seamless cross-materialization)
    const planeGeo = new THREE.PlaneGeometry(1, 1);
    const matImgA = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTex: { value: fallbackTex },
        uReveal: { value: 0 },
        uIsBrightBg: { value: 0 },
      },
      vertexShader: IMAGE_VERTEX_SHADER,
      fragmentShader: IMAGE_FRAGMENT_SHADER,
    });
    const matImgB = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTex: { value: fallbackTex },
        uReveal: { value: 0 },
        uIsBrightBg: { value: 0 },
      },
      vertexShader: IMAGE_VERTEX_SHADER,
      fragmentShader: IMAGE_FRAGMENT_SHADER,
    });

    const meshImgA = new THREE.Mesh(planeGeo, matImgA);
    const meshImgB = new THREE.Mesh(planeGeo, matImgB);
    meshImgA.position.z = -0.04;
    meshImgB.position.z = -0.03;

    // Subtle background ambient particle dust
    const dustCount = isMobile ? 260 : 520;
    const dustCloud = createScatteredParticles(dustCount, 7711);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustCloud.pos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xb0b0b0,
      size: 0.016,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);

    const group = new THREE.Group();
    group.add(meshImgA, meshImgB, points);
    scene.add(dustPoints, group);

    // Preload and sample all 8 supplied images sequentially (Stage 1 first for instant readiness)
    let cancelled = false;

    async function preloadDivisions() {
      for (let i = 0; i < DIVISIONS.length; i++) {
        if (cancelled) return;
        const stageIdx = i + 1;
        const div = DIVISIONS[i];
        try {
          const img = await loadHtmlImage(div.image);
          if (cancelled) return;
          const sampled = sampleImageToParticles(img, count, 1000 + stageIdx * 73);
          const tex = new THREE.Texture(img);
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;

          textures[stageIdx] = tex;
          stageData[stageIdx] = sampled;
        } catch (err) {
          console.warn(`Failed to sample division ${div.key}`, err);
          stageData[stageIdx] = createScatteredParticles(count, 1000 + stageIdx);
        }
      }
    }
    preloadDivisions();

    // Track currently bound segment so GPU attributes only re-upload on segment boundary or preload finish
    let boundSeg = -1;
    let boundVersionA = false;
    let boundVersionB = false;

    const syncStageBuffers = (idxA, idxB) => {
      const dataA = stageData[idxA] || introCloud;
      const dataB = stageData[idxB] || stageData[idxA] || introCloud;
      const readyA = Boolean(stageData[idxA]);
      const readyB = Boolean(stageData[idxB]);

      if (idxA !== boundSeg || readyA !== boundVersionA || readyB !== boundVersionB) {
        boundSeg = idxA;
        boundVersionA = readyA;
        boundVersionB = readyB;

        posABuf.set(dataA.pos);
        briABuf.set(dataA.bri);
        posBBuf.set(dataB.pos);
        briBBuf.set(dataB.bri);
        posAAttr.needsUpdate = true;
        briAAttr.needsUpdate = true;
        posBAttr.needsUpdate = true;
        briBAttr.needsUpdate = true;

        // Sync Layer B image textures and aspect-preserved plane dimensions
        const texA = textures[idxA] || fallbackTex;
        const texB = textures[idxB] || fallbackTex;
        const sizeA = computeImagePlaneSize(dataA.aspect);
        const sizeB = computeImagePlaneSize(dataB.aspect);

        matImgA.uniforms.uTex.value = texA;
        matImgA.uniforms.uIsBrightBg.value = dataA.isBrightBg ? 1.0 : 0.0;
        meshImgA.scale.set(sizeA.planeW, sizeA.planeH, 1);

        matImgB.uniforms.uTex.value = texB;
        matImgB.uniforms.uIsBrightBg.value = dataB.isBrightBg ? 1.0 : 0.0;
        meshImgB.scale.set(sizeB.planeW, sizeB.planeH, 1);
      }
    };

    let clock = new THREE.Clock();
    let lastSoftwareRender = 0;
    let rafId;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!isVisibleRef.current) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      if (isSoftware && elapsed - lastSoftwareRender < 0.072) return;
      lastSoftwareRender = elapsed;

      const mobileNow = window.innerWidth < 768;
      const p = progressRef.current;
      const {
        idxA,
        idxB,
        blend,
        scatter,
        revealA,
        revealB,
        settledStage,
        exitEnv,
        camOutroOffset,
      } = computeMaterializationState(p, DIVISIONS.length, hasOutro);

      syncStageBuffers(idxA, idxB);

      const masterEnv = mode === "page" ? 1 : particleEnvRef.current;

      // Update GPU particle morphing uniforms
      ptMat.uniforms.uBlend.value = blend;
      ptMat.uniforms.uScatter.value = scatter;
      ptMat.uniforms.uTime.value = elapsed;

      // Balanced ~18-20% calmer brightness; fade cleanly during entry and exit envelopes
      const maxReveal = Math.max(revealA, revealB);
      ptMat.uniforms.uAlpha.value = lerp(0.76, 0.34, maxReveal) * masterEnv;
      dustMat.opacity = 0.22 * masterEnv;

      // Layer B texture reveal uniforms (image dissolves gracefully into particles during outro)
      const imgEntry = mode === "page" ? 1 : entryEnvRef.current;
      matImgA.uniforms.uReveal.value = idxA === 0 ? 0 : revealA * imgEntry;
      matImgB.uniforms.uReveal.value = idxB === 0 ? 0 : revealB * imgEntry;

      // Scroll-driven camera zoom-in when resolved, pull-back during transitions/entry/outro (ZERO hover!)
      const getTargetX = (stIdx) => {
        if (mobileNow || stIdx === 0) return 0;
        return stIdx % 2 === 1 ? 0.92 : -0.92;
      };
      const targetGroupX = lerp(getTargetX(idxA), getTargetX(idxB), blend);
      const targetGroupY = mobileNow ? (settledStage === 0 ? 0.1 : 0.48) : 0.0;
      const targetScale = mobileNow ? 0.72 : 1.0;

      group.position.x = lerp(group.position.x, targetGroupX, 0.06);
      group.position.y = lerp(group.position.y, targetGroupY, 0.06);
      group.scale.setScalar(lerp(group.scale.x, targetScale, 0.06));

      // Gentle scroll-driven perspective sway (strictly NO mouse hover!)
      const subtleYaw = Math.sin(p * Math.PI * 4.0) * 0.09;
      const subtlePitch = Math.cos(p * Math.PI * 3.0) * 0.04;
      group.rotation.y = lerp(group.rotation.y, subtleYaw, 0.05);
      group.rotation.x = lerp(group.rotation.x, subtlePitch, 0.05);

      // Camera pulls back smoothly at entry (from quote) and outro (into next section)
      const entryCamPullback = (1 - entryEnvRef.current) * 1.35;
      const targetCamZ =
        (mobileNow ? 5.25 : 4.35) +
        scatter * 1.15 -
        maxReveal * 0.28 +
        entryCamPullback +
        camOutroOffset;
      const targetCamX = Math.sin(p * Math.PI * 2.0) * 0.14;
      const targetCamY = Math.cos(p * Math.PI * 2.0) * 0.06;

      camera.position.x = lerp(camera.position.x, targetCamX, 0.05);
      camera.position.y = lerp(camera.position.y, targetCamY, 0.05);
      camera.position.z = lerp(camera.position.z, targetCamZ, 0.055);
      camera.lookAt(0, 0, 0);

      dustPoints.rotation.y += dt * 0.025;

      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      const pr = isSoftware ? 1 : Math.min(window.devicePixelRatio, 1.5);
      ptMat.uniforms.uPixelRatio.value = pr;
    };
    window.addEventListener("resize", onResize);

    const handleLost = (e) => {
      e.preventDefault();
      cancelAnimationFrame(rafId);
    };
    const handleRestored = () => {
      clock = new THREE.Clock();
      tick();
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", handleRestored);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", handleRestored);
      renderer.dispose();
      ptGeo.dispose();
      planeGeo.dispose();
      dustGeo.dispose();
      ptMat.dispose();
      matImgA.dispose();
      matImgB.dispose();
      dustMat.dispose();
      fallbackTex.dispose();
      textures.forEach((tx) => {
        if (tx) tx.dispose();
      });
    };
  }, [prefersReduced, hasOutro]);

  const jumpToStage = (stageIdx) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const totalSegments = DIVISIONS.length + (hasOutro ? OUTRO_SPAN : 0);
    const targetNorm =
      stageIdx === 0
        ? 0.0
        : stageIdx >= DIVISIONS.length
        ? hasOutro
          ? (DIVISIONS.length + 0.02) / totalSegments
          : 0.99
        : (stageIdx + 0.14) / totalSegments;
    const targetY = docTop + targetNorm * scrollable;
    if (window.__aintrixLenis) {
      window.__aintrixLenis.scrollTo(targetY, { duration: 1.0 });
    } else {
      window.scrollTo({
        top: targetY,
        behavior: "smooth",
      });
    }
  };

  // Reduced-motion / non-WebGL accessible fallback
  if (webglFallback) {
    return (
      <section
        id={sectionId}
        className="relative border-t border-white/[0.15] bg-[#050505] py-24"
        data-testid={testId}
      >
        <div className="max-w-[1440px] mx-auto px-6 md:px-10">
          <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-4">
            The Ecosystem
          </div>
          <h2
            className="font-display text-3xl md:text-5xl tracking-crush text-white mb-6"
            data-testid={mode === "page" ? "ecosystem-title" : "ecosystem-preview-title"}
          >
            {stages[0].name}
          </h2>
          <p className="text-smoke text-base md:text-lg max-w-2xl mb-16">
            {stages[0].body}
          </p>
          <div className="space-y-14 border-t border-white/[0.12] pt-12">
            {DIVISIONS.map((d) => (
              <div
                key={d.key}
                data-testid={`ecosystem-item-${d.key}`}
                className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center border-b border-white/[0.1] pb-12"
              >
                <div className="md:col-span-5">
                  <img
                    src={d.image}
                    alt={d.name}
                    className="w-full h-auto max-h-[340px] object-contain grayscale contrast-125"
                    style={{
                      WebkitMaskImage:
                        "radial-gradient(ellipse at center, black 50%, transparent 98%)",
                      maskImage:
                        "radial-gradient(ellipse at center, black 50%, transparent 98%)",
                    }}
                  />
                </div>
                <div className="md:col-span-7">
                  <div className="font-mono text-xs uppercase tracking-[0.25em] text-smoke mb-2">
                    {d.n} / 0{DIVISIONS.length} · {d.tag}
                  </div>
                  <h3 className="font-display text-2xl md:text-4xl text-white mb-3">
                    {d.name}
                  </h3>
                  <p className="text-smoke text-sm md:text-base leading-relaxed max-w-xl">
                    {d.body}
                  </p>
                  {d.venture && (
                    <div className="mt-4 pt-3.5 border-t border-white/15">
                      <div className="text-[10px] font-mono uppercase tracking-[0.26em] text-muted mb-1">
                        {d.venture.label}
                      </div>
                      <div className="font-display text-base md:text-lg text-white">
                        {d.venture.name}
                      </div>
                    </div>
                  )}
                  {d.key === "ryze" && (
                    <a
                      href="https://www.ryzeworks.tech"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-white"
                    >
                      Visit Ryzeworks <ArrowUpRight size={14} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const current = stages[activeStage] || stages[0];
  const isIntro = activeStage === 0;
  const textOnRight = !isIntro && activeStage % 2 === 0;

  return (
    <section
      ref={trackRef}
      id={sectionId}
      data-testid={testId}
      className="relative w-full"
      style={{ height: `${(DIVISIONS.length + (hasOutro ? 0.65 : 1)) * 100}vh` }}
    >
      {/* Hidden accessible markers preserving division test IDs */}
      <div className="sr-only">
        {DIVISIONS.map((d) => (
          <div key={d.key} data-testid={`ecosystem-item-${d.key}`}>
            {d.name} — {d.body}
          </div>
        ))}
      </div>

      {/* Sticky 100vh Full-Screen Storytelling Stage (ZERO hover interactions) */}
      <div ref={stickyStageRef} className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Persistent Three.js Canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
          data-testid="ecosystem-canvas"
        />

        {/* Atmospheric vignette + localized dark contrast backing behind active text column */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: textOnRight
              ? "radial-gradient(ellipse 52% 65% at 78% 52%, rgba(5,5,5,0.72) 0%, rgba(5,5,5,0.22) 60%, transparent 100%)"
              : "radial-gradient(ellipse 52% 65% at 24% 52%, rgba(5,5,5,0.72) 0%, rgba(5,5,5,0.22) 60%, transparent 100%)",
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[54%] md:hidden bg-gradient-to-t from-[#050505] via-[#050505]/90 to-transparent" />

        {/* HUD & Content Layer fading gracefully with Entry / Outro Envelopes */}
        <div ref={hudWrapRef} className="relative z-20 h-full pointer-events-none">

        {/* Top Minimal HUD Progress Indicator */}
        <div className="relative z-20 max-w-[1600px] mx-auto px-6 md:px-10 pt-24 md:pt-28 flex items-center justify-between pointer-events-none">
          <div
            className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.28em] text-smoke"
            data-testid="ecosystem-progress-indicator"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            <span>
              {isIntro
                ? `00 / 0${DIVISIONS.length} — THE ECOSYSTEM`
                : `${current.n} / 0${DIVISIONS.length} — ${current.name}`}
            </span>
          </div>

          {mode === "embedded" && (
            <button
              type="button"
              onClick={() => {
                const el = trackRef.current;
                if (el) {
                  window.scrollTo({
                    top: window.scrollY + el.getBoundingClientRect().bottom + 20,
                    behavior: "smooth",
                  });
                }
              }}
              className="pointer-events-auto hidden sm:inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.24em] text-muted hover:text-white transition-colors"
            >
              Skip chapter <ArrowDown size={12} />
            </button>
          )}
        </div>

        {/* Floating Division Content (NO cards, fades cleanly as image materializes) */}
        <div className="relative z-20 max-w-[1600px] mx-auto px-6 md:px-10 h-[calc(100svh-120px)] flex flex-col justify-end pb-20 md:pb-0 md:justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            {isIntro ? (
              <motion.div
                key="stage-intro"
                initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
                animate={{
                  opacity: textShown ? 1 : 0,
                  y: textShown ? 0 : -12,
                  filter: textShown ? "blur(0px)" : "blur(6px)",
                }}
                exit={{ opacity: 0, y: -18, filter: "blur(6px)" }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-xl"
              >
                <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-4 flex items-center gap-3">
                  <span className="w-6 h-px bg-white/50" />
                  (04) {current.tag}
                </div>
                <h2
                  data-testid={
                    mode === "page" ? "ecosystem-title" : "ecosystem-preview-title"
                  }
                  className="font-display text-3xl sm:text-4xl md:text-5xl tracking-crush leading-[0.98] text-white mb-5"
                >
                  {current.name}
                </h2>
                <p className="text-smoke text-sm sm:text-base leading-relaxed max-w-lg">
                  {current.body}
                </p>
                <div className="mt-8 inline-flex items-center gap-3 text-[10px] font-mono uppercase tracking-[0.28em] text-white/80">
                  <span>Scroll to materialize</span>
                  <span className="w-8 h-px bg-white/40" />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`stage-${current.key}`}
                initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
                animate={{
                  opacity: textShown ? 1 : 0.15,
                  y: textShown ? 0 : 8,
                  filter: textShown ? "blur(0px)" : "blur(4px)",
                }}
                exit={{ opacity: 0, y: -18, filter: "blur(6px)" }}
                transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full flex ${
                  textOnRight ? "md:justify-end" : "md:justify-start"
                }`}
              >
                <div className="max-w-md md:w-[34%]">
                  <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.28em] text-smoke mb-3.5">
                    <span className="text-white">
                      {current.n} / 0{DIVISIONS.length}
                    </span>
                    <span className="w-5 h-px bg-white/35" />
                    <span>{current.tag}</span>
                  </div>

                  <h3 className="font-display text-3xl sm:text-4xl md:text-[2.65rem] tracking-crush leading-[1.0] text-white mb-4">
                    {current.name}
                  </h3>

                  <p className="text-smoke text-sm sm:text-base leading-relaxed">
                    {current.body}
                  </p>

                  {current.venture && (
                    <div className="mt-6 pt-5 border-t border-white/15">
                      <div className="flex items-center gap-2.5 text-[10px] font-mono uppercase tracking-[0.28em] text-muted mb-1.5">
                        <span className="h-1 w-1 rounded-full bg-white/75" />
                        <span>{current.venture.label}</span>
                      </div>
                      <div
                        className="font-display text-lg sm:text-xl tracking-tight2 text-white"
                        data-testid={`ecosystem-venture-${current.key}`}
                      >
                        {current.venture.name}
                      </div>
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-4 pointer-events-auto">
                    {current.featured && (
                      <span className="px-3 py-1 rounded-full border border-white/25 bg-[#111111] text-[10px] font-mono uppercase tracking-[0.25em] text-white">
                        Featured Division
                      </span>
                    )}
                    {current.key === "ryze" && (
                      <a
                        href="https://www.ryzeworks.tech"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-white hover:text-smoke border-b border-white/30 pb-1 transition-colors"
                      >
                        Explore Ryzeworks <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Minimal Division Jump Rail */}
        <div className="absolute bottom-6 inset-x-0 z-30 pointer-events-none">
          <div className="max-w-[1600px] mx-auto px-6 md:px-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 pointer-events-auto overflow-x-auto max-w-full py-1">
              {stages.map((s, idx) => {
                const isActive = idx === activeStage;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => jumpToStage(idx)}
                    aria-label={`Jump to ${s.name}`}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.2em] transition-colors duration-300 ${
                      isActive
                        ? "bg-white text-[#050505] font-medium"
                        : "text-muted hover:text-white border border-white/15 bg-[#0a0a0a]/75"
                    }`}
                  >
                    {idx === 0 ? "Intro" : s.n}
                  </button>
                );
              })}
            </div>

            <div className="hidden md:block text-[10px] font-mono uppercase tracking-[0.24em] text-muted">
              Scroll-Driven Particle Materialization
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
