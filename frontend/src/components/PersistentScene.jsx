import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useScrollSignal } from "../store/scrollStore";

/**
 * PersistentScene — Pure imperative Three.js WebGL intelligence engine.
 *
 * Features:
 *  - Real-time 3D Particle Brain (two folded hemispheres + cerebellum + neural filaments)
 *  - Smooth scroll-driven morphing:
 *      Hero (Neural Brain on right) -> Cosmic Particle Field -> Iridescent Orbital Core -> Convergent Halo
 *  - Interactive cursor-hover particle physics:
 *      Particles organically part, swirl, and illuminate near the cursor ray and spring back smoothly.
 *  - Floating monochrome geometric tetrahedron accents (white, silver, grayscale).
 *  - Adapts particle count for mobile & respects prefers-reduced-motion.
 */

function lerp(a, b, t) {
  return a + (b - a) * t;
}
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Deterministic pseudo-random so neural structures look sculptural & consistent
function mulberry32(seed) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateTargets(count, rand) {
  const brainPos = new Float32Array(count * 3);
  const fieldPos = new Float32Array(count * 3);
  const orbitPos = new Float32Array(count * 3);
  const haloPos = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const cWhite = new THREE.Color("#FFFFFF");
  const cSilverLight = new THREE.Color("#E2E2E2");
  const cSilverMid = new THREE.Color("#A6A6A6");
  const cSilverDark = new THREE.Color("#6D6D6D");
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);

    // ---- 1. Sculpted Neural Brain ----
    if (i < count * 0.84) {
      // Two cerebral hemispheres separated by longitudinal fissure
      const hemi = i % 2 === 0 ? 1 : -1;
      const shell = 0.72 + 0.28 * Math.pow(rand(), 0.45);
      let x = Math.sin(phi) * Math.cos(theta);
      let y = Math.cos(phi);
      let z = Math.sin(phi) * Math.sin(theta);

      // Gyri / sulci cortical folding ripples
      const fold =
        1 +
        0.095 * Math.sin(x * 7.5 + z * 4.0) * Math.cos(y * 6.5) +
        0.055 * Math.sin(z * 11.0 - y * 8.0);

      // Shape hemisphere: elongate front-to-back (z), flatten medial wall (x toward 0)
      x = Math.abs(x) * 0.72 + 0.08; // keep away from fissure center
      if (hemi < 0) x = -x;
      y = y * 0.84 + 0.14;
      z = z * 1.18;

      // Slight frontal taper & temporal lobe bulge
      const temporal = Math.exp(-Math.pow(y + 0.15, 2) * 5.0) * 0.18;
      x += hemi * temporal;

      brainPos[i3] = x * shell * fold * 1.32;
      brainPos[i3 + 1] = y * shell * fold * 1.18;
      brainPos[i3 + 2] = z * shell * fold * 1.25;
    } else if (i < count * 0.94) {
      // Cerebellum (lower back)
      const r = 0.36 + 0.16 * rand();
      const side = i % 2 === 0 ? 0.26 : -0.26;
      const striation = 1 + 0.07 * Math.sin(phi * 16.0);
      brainPos[i3] = Math.sin(phi) * Math.cos(theta) * r * 1.15 + side;
      brainPos[i3 + 1] = Math.cos(phi) * r * 0.78 - 0.56;
      brainPos[i3 + 2] = Math.sin(phi) * Math.sin(theta) * r * striation - 0.72;
    } else {
      // Floating synaptic halo around brain
      const r = 1.65 + rand() * 1.45;
      brainPos[i3] = r * Math.sin(phi) * Math.cos(theta);
      brainPos[i3 + 1] = r * Math.cos(phi) * 0.78;
      brainPos[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }

    // ---- 2. Cosmic Neural Wave Field ----
    const fx = (rand() - 0.5) * 9.0;
    const fz = (rand() - 0.5) * 5.2;
    const fy =
      Math.sin(fx * 0.7) * Math.cos(fz * 0.8) * 0.9 + (rand() - 0.5) * 1.6;
    fieldPos[i3] = fx;
    fieldPos[i3 + 1] = fy;
    fieldPos[i3 + 2] = fz;

    // ---- 3. Iridescent Orbital Core & Rings ----
    if (i < count * 0.45) {
      // Dense undulating core sphere
      const r = 0.78 + 0.18 * Math.sin(theta * 4 + phi * 3);
      orbitPos[i3] = r * Math.sin(phi) * Math.cos(theta);
      orbitPos[i3 + 1] = r * Math.cos(phi);
      orbitPos[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    } else {
      // Tilted concentric orbital rings
      const ringIdx = i % 3;
      const rad = 1.45 + ringIdx * 0.42 + (rand() - 0.5) * 0.08;
      const ang = rand() * Math.PI * 2;
      const tilt = (ringIdx - 1) * 0.32;
      const rx = Math.cos(ang) * rad;
      const rz = Math.sin(ang) * rad;
      orbitPos[i3] = rx;
      orbitPos[i3 + 1] = rz * Math.sin(tilt) + (rand() - 0.5) * 0.06;
      orbitPos[i3 + 2] = rz * Math.cos(tilt);
    }

    // ---- 4. Convergent Final CTA Halo ----
    const hRad = 1.35 + Math.pow(rand(), 0.7) * 2.1;
    const hAng = rand() * Math.PI * 2;
    haloPos[i3] = Math.cos(hAng) * hRad;
    haloPos[i3 + 1] = Math.sin(hAng) * hRad * 0.62 + (rand() - 0.5) * 0.4;
    haloPos[i3 + 2] = (rand() - 0.5) * 1.4;

    // ---- Monochrome Palette: White -> Silver -> Grayscale depth ----
    const t = clamp01((brainPos[i3 + 2] + 1.4) / 2.8);
    if (rand() > 0.90) {
      tmpColor.copy(cWhite);
    } else if (t < 0.42) {
      tmpColor.copy(cSilverDark).lerp(cSilverMid, t / 0.42);
    } else {
      tmpColor.copy(cSilverMid).lerp(cSilverLight, (t - 0.42) / 0.58);
    }
    colors[i3] = tmpColor.r;
    colors[i3 + 1] = tmpColor.g;
    colors[i3 + 2] = tmpColor.b;

    sizes[i] = 0.8 + rand() * 1.9;
  }

  return { brainPos, fieldPos, orbitPos, haloPos, colors, sizes };
}

function buildScene(isMobile, variant, isSoftware = false) {
  const scene = new THREE.Scene();
  const rand = mulberry32(202608);

  const count = isSoftware
    ? variant === "ambient"
      ? 360
      : 720
    : variant === "ambient"
    ? isMobile
      ? 420
      : 900
    : isMobile
    ? 750
    : 1800;
  const { brainPos, fieldPos, orbitPos, haloPos, colors, sizes } = generateTargets(count, rand);

  const currentPos = new Float32Array(variant === "ambient" ? fieldPos : brainPos);
  const velocities = new Float32Array(count * 3);
  const energy = new Float32Array(count);

  const ptGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(currentPos, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const energyAttr = new THREE.BufferAttribute(energy, 1);
  energyAttr.setUsage(THREE.DynamicDrawUsage);

  ptGeo.setAttribute("position", posAttr);
  ptGeo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  ptGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  ptGeo.setAttribute("aEnergy", energyAttr);

  const ptMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uOpacity: { value: variant === "ambient" ? 0.58 : 1.0 },
      uTime: { value: 0 },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aEnergy;
      varying vec3 vColor;
      varying float vEnergy;
      uniform float uPixelRatio;
      void main() {
        vColor = aColor;
        vEnergy = aEnergy;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float sizeBoost = 1.0 + aEnergy * 1.45;
        float rawSize = aSize * sizeBoost * uPixelRatio * (19.5 / max(1.0, -mvPosition.z));
        gl_PointSize = min(rawSize, 22.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vEnergy;
      uniform float uOpacity;
      void main() {
        float r = length(gl_PointCoord - vec2(0.5)) * 2.0;
        if (r > 1.0) discard;
        // Defined luminous core with clean anti-aliased edge and tight micro-halo
        float core = 1.0 - smoothstep(0.24, 0.74, r);
        float rimGlow = pow(1.0 - r, 3.0) * 0.16;
        float shape = clamp(core * 0.92 + rimGlow, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 1.0, 1.0), clamp(vEnergy * 0.78, 0.0, 0.9));
        gl_FragColor = vec4(col, shape * uOpacity * (0.83 + vEnergy * 0.52));
      }
    `,
  });

  const points = new THREE.Points(ptGeo, ptMat);

  // ---- Neural Synaptic Filaments (connect close brain nodes) ----
  const filamentLimit = variant === "ambient" ? 0 : isMobile ? 90 : 180;
  const lineVerts = [];
  const lineColors = [];
  if (filamentLimit > 0) {
    for (let i = 0; i < filamentLimit; i++) {
      const a = Math.floor(rand() * (count * 0.8));
      let bestB = (a + 7) % Math.floor(count * 0.8);
      let bestD = 999;
      for (let k = 0; k < 18; k++) {
        const cand = Math.floor(rand() * (count * 0.8));
        const dx = brainPos[cand * 3] - brainPos[a * 3];
        const dy = brainPos[cand * 3 + 1] - brainPos[a * 3 + 1];
        const dz = brainPos[cand * 3 + 2] - brainPos[a * 3 + 2];
        const d = dx * dx + dy * dy + dz * dz;
        if (d > 0.04 && d < bestD) {
          bestD = d;
          bestB = cand;
        }
      }
      lineVerts.push(
        brainPos[a * 3],
        brainPos[a * 3 + 1],
        brainPos[a * 3 + 2],
        brainPos[bestB * 3],
        brainPos[bestB * 3 + 1],
        brainPos[bestB * 3 + 2]
      );
      lineColors.push(
        colors[a * 3],
        colors[a * 3 + 1],
        colors[a * 3 + 2],
        colors[bestB * 3],
        colors[bestB * 3 + 1],
        colors[bestB * 3 + 2]
      );
    }
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(lineVerts, 3));
  lineGeo.setAttribute("color", new THREE.Float32BufferAttribute(lineColors, 3));
  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: variant === "ambient" ? 0 : 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const filaments = new THREE.LineSegments(lineGeo, lineMat);

  // ---- Floating Monochrome Geometric Tetrahedra ----
  const prismCount = isMobile ? 18 : 36;
  const prismGeo = new THREE.TetrahedronGeometry(0.062, 0);
  const prismMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: variant === "ambient" ? 0.28 : 0.42,
    blending: THREE.AdditiveBlending,
  });
  const prisms = new THREE.InstancedMesh(prismGeo, prismMat, prismCount);
  const prismBase = [];
  const prismDummy = new THREE.Object3D();
  const prismPalette = [
    new THREE.Color("#FFFFFF"),
    new THREE.Color("#D4D4D4"),
    new THREE.Color("#A3A3A3"),
    new THREE.Color("#737373"),
  ];
  for (let i = 0; i < prismCount; i++) {
    const px = (rand() - 0.5) * 9.5;
    const py = (rand() - 0.5) * 5.8;
    const pz = (rand() - 0.5) * 3.5 - 0.5;
    prismBase.push({
      x: px,
      y: py,
      z: pz,
      ox: px,
      oy: py,
      oz: pz,
      vx: 0,
      vy: 0,
      rx: rand() * Math.PI,
      ry: rand() * Math.PI,
      speed: 0.4 + rand() * 0.8,
      scale: 0.65 + rand() * 1.15,
    });
    prismDummy.position.set(px, py, pz);
    prismDummy.scale.setScalar(prismBase[i].scale);
    prismDummy.updateMatrix();
    prisms.setMatrixAt(i, prismDummy.matrix);
    prisms.setColorAt(i, prismPalette[i % prismPalette.length]);
  }
  prisms.instanceMatrix.needsUpdate = true;
  if (prisms.instanceColor) prisms.instanceColor.needsUpdate = true;

  const group = new THREE.Group();
  group.add(points, filaments);
  scene.add(group, prisms);

  return {
    scene,
    group,
    points,
    filaments,
    prisms,
    prismBase,
    prismDummy,
    data: {
      count,
      currentPos,
      velocities,
      energy,
      posAttr,
      energyAttr,
      brainPos,
      fieldPos,
      orbitPos,
      haloPos,
    },
    mats: { ptMat, lineMat, prismMat },
    geos: { ptGeo, lineGeo, prismGeo },
  };
}

export default function PersistentScene({ variant = "story" }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const loaded = useScrollSignal((s) => s.loaded);
  const loadedRef = useRef(loaded);
  const variantRef = useRef(variant);
  const [contextLost, setContextLost] = useState(false);
  const contextLostRef = useRef(false);

  useEffect(() => {
    loadedRef.current = loaded;
  }, [loaded]);
  useEffect(() => {
    variantRef.current = variant;
  }, [variant]);
  useEffect(() => {
    contextLostRef.current = contextLost;
  }, [contextLost]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isMobile = window.innerWidth < 768;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch (e) {
      console.warn("WebGL not available", e);
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
    const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : "";
    const isSoftware = /swiftshader|llvmpipe|software/i.test(gpuStr);
    const dprCap = isSoftware ? 1 : Math.min(window.devicePixelRatio, 2);

    renderer.setPixelRatio(dprCap);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);

    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, isMobile ? 5.6 : 4.7);

    const built = buildScene(isMobile, variant, isSoftware);
    const {
      scene,
      group,
      filaments,
      prisms,
      prismBase,
      prismDummy,
      data,
      mats,
      geos,
    } = built;
    mats.ptMat.uniforms.uPixelRatio.value = dprCap;

    // Raycaster for accurate 3D cursor repulsion in world/group space
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(99, 99);
    const smoothMouse = { x: 0, y: 0 };
    const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitWorld = new THREE.Vector3();
    const hitLocal = new THREE.Vector3();
    const hitPrismLocal = new THREE.Vector3();
    let cursorActive = false;
    let cursorIdleTimer = null;

    const onMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerNDC.set(nx, ny);
      smoothMouse.x = nx;
      smoothMouse.y = ny;
      cursorActive = true;
      clearTimeout(cursorIdleTimer);
      cursorIdleTimer = setTimeout(() => {
        cursorActive = false;
      }, 2400);
    };
    const onLeave = () => {
      cursorActive = false;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave);

    let clock = new THREE.Clock();
    let lastSoftwareRender = 0;
    let currentSceneOp = 0;
    let rafId;

    const tick = () => {
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      if (isSoftware && elapsed - lastSoftwareRender < 0.068) return;
      lastSoftwareRender = elapsed;

      const st = useScrollSignal.getState();
      const p = clamp01(st.progress);
      const vel = st.velocity;
      const isStory = variantRef.current === "story";

      // Smooth crossfade & post-hero dimming so Philosophy & Journey Timeline stay crisp and readable
      const ecoSupp = typeof st.ecosystemSuppression === "number"
        ? clamp01(st.ecosystemSuppression)
        : st.ecosystemActive
        ? 1
        : 0;
      const ecoHandoff = 1 - ecoSupp;
      // Full crisp intensity on Hero (p <= 0.14); subtly calmer behind mid/timeline chapters
      const timelineCalm = isStory ? 1 - 0.56 * smoothstep(0.16, 0.58, p) : 1;
      const baseOp = (isStory ? 1 : 0.65) * timelineCalm;
      const targetOp =
        loadedRef.current && !contextLostRef.current
          ? baseOp * ecoHandoff
          : 0;
      currentSceneOp = lerp(currentSceneOp, targetOp, 0.12);
      if (wrapRef.current) {
        wrapRef.current.style.opacity = String(currentSceneOp < 0.005 ? 0 : currentSceneOp);
      }
      if (currentSceneOp < 0.005 && ecoSupp > 0.98) return;

      // ---- Group positioning across scroll chapters ----
      if (isStory) {
        // Hero: neural brain sits on the right on desktop; centered subtly on mobile
        const heroOffsetX = isMobile ? 0.0 : 1.35;
        const w1 = smoothstep(0.08, 0.28, p);
        const w2 = smoothstep(0.28, 0.52, p);
        const w3 = smoothstep(0.55, 0.78, p);
        const w4 = smoothstep(0.78, 0.96, p);

        const targetX =
          heroOffsetX * (1 - w1) +
          -0.25 * (w1 * (1 - w2)) +
          (isMobile ? 0 : 1.15) * (w2 * (1 - w3)) +
          (isMobile ? 0 : -1.05) * (w3 * (1 - w4)) +
          0 * w4;
        const targetY = isMobile ? 0.35 * (1 - w1) : 0.08 * (1 - w1) - 0.1 * w2 + 0.05 * w4;

        group.position.x = lerp(group.position.x, targetX, 0.055);
        group.position.y = lerp(group.position.y, targetY, 0.055);
        group.rotation.y += dt * (0.14 + Math.min(Math.abs(vel) * 0.002, 0.35));
        group.rotation.x = lerp(group.rotation.x, smoothMouse.y * 0.26 + p * 0.35, 0.05);
        group.rotation.z = lerp(group.rotation.z, -smoothMouse.x * 0.12, 0.05);

        const targetScale = isMobile ? 0.78 : lerp(1.02, 1.12, w2) * (1 - w4 * 0.06);
        group.scale.setScalar(lerp(group.scale.x, targetScale, 0.06));
      } else {
        group.position.set(0, 0, -0.5);
        group.rotation.y = elapsed * 0.035 + smoothMouse.x * 0.12;
        group.rotation.x = smoothMouse.y * 0.08;
      }

      // Camera subtle parallax
      camera.position.x = lerp(camera.position.x, smoothMouse.x * 0.22, 0.04);
      camera.position.y = lerp(camera.position.y, smoothMouse.y * 0.14, 0.04);
      camera.lookAt(0, 0, 0);

      // Compute cursor 3D intersection on the group's Z plane
      group.updateMatrixWorld();
      hitPlane.set(new THREE.Vector3(0, 0, 1), -group.position.z);
      raycaster.setFromCamera(pointerNDC, camera);
      const hasHit = cursorActive && raycaster.ray.intersectPlane(hitPlane, hitWorld);
      if (hasHit) {
        hitLocal.copy(hitWorld);
        group.worldToLocal(hitLocal);
        hitPrismLocal.copy(hitWorld);
      }

      // ---- Particle morphing + cursor repulsion physics ----
      if (!prefersReduced) {
        const {
          count,
          currentPos,
          velocities,
          energy,
          posAttr,
          energyAttr,
          brainPos,
          fieldPos,
          orbitPos,
          haloPos,
        } = data;

        // Blend weights across 4 formations on Home
        const tField = isStory ? smoothstep(0.10, 0.30, p) * (1 - smoothstep(0.32, 0.50, p)) : 1;
        const tOrbit = isStory ? smoothstep(0.32, 0.50, p) * (1 - smoothstep(0.76, 0.90, p)) : 0;
        const tHalo = isStory ? smoothstep(0.76, 0.92, p) : 0;
        const tBrain = isStory ? Math.max(0, 1 - tField - tOrbit - tHalo) : 0;

        const radius = isStory ? 1.35 : 1.75;
        const radiusSq = radius * radius;

        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          // Target coordinate
          let tx =
            brainPos[i3] * tBrain +
            fieldPos[i3] * tField +
            orbitPos[i3] * tOrbit +
            haloPos[i3] * tHalo;
          let ty =
            brainPos[i3 + 1] * tBrain +
            fieldPos[i3 + 1] * tField +
            orbitPos[i3 + 1] * tOrbit +
            haloPos[i3 + 1] * tHalo;
          let tz =
            brainPos[i3 + 2] * tBrain +
            fieldPos[i3 + 2] * tField +
            orbitPos[i3 + 2] * tOrbit +
            haloPos[i3 + 2] * tHalo;

          // Subtle living organic breathing motion
          const phase = i * 0.017 + elapsed * 1.15;
          tx += Math.sin(phase) * 0.022;
          ty += Math.cos(phase * 0.87) * 0.022;

          let px = currentPos[i3];
          let py = currentPos[i3 + 1];
          let pz = currentPos[i3 + 2];

          let vx = velocities[i3];
          let vy = velocities[i3 + 1];
          let vz = velocities[i3 + 2];

          // Spring back toward formation target
          vx += (tx - px) * 0.068;
          vy += (ty - py) * 0.068;
          vz += (tz - pz) * 0.068;

          // Cursor hover repulsion + swirl curl
          let targetEnergy = 0;
          if (hasHit) {
            const dx = px - hitLocal.x;
            const dy = py - hitLocal.y;
            const dz = pz - hitLocal.z;
            const distSq = dx * dx + dy * dy + dz * dz * 0.35;
            if (distSq < radiusSq && distSq > 0.0001) {
              const dist = Math.sqrt(distSq);
              const strength = Math.pow(1 - dist / radius, 2);
              const inv = 1 / dist;
              // Radial push + tangential vortex swirl
              vx += (dx * inv * 0.075 - dy * inv * 0.042) * strength;
              vy += (dy * inv * 0.075 + dx * inv * 0.042) * strength;
              vz += (dz * inv * 0.04) * strength;
              targetEnergy = strength;
            }
          }

          vx *= 0.82;
          vy *= 0.82;
          vz *= 0.82;

          px += vx;
          py += vy;
          pz += vz;

          currentPos[i3] = px;
          currentPos[i3 + 1] = py;
          currentPos[i3 + 2] = pz;
          velocities[i3] = vx;
          velocities[i3 + 1] = vy;
          velocities[i3 + 2] = vz;
          energy[i] = lerp(energy[i], targetEnergy, 0.18);
        }

        posAttr.needsUpdate = true;
        energyAttr.needsUpdate = true;

        // Filaments fade out as brain dissolves into field
        const filOp = isStory
          ? (1 - smoothstep(0.10, 0.25, p)) * 0.24
          : 0;
        mats.lineMat.opacity = filOp;
        filaments.visible = filOp > 0.01;

        // Update floating geometric tetrahedra + cursor scatter
        for (let i = 0; i < prismBase.length; i++) {
          const b = prismBase[i];
          const targetX = b.ox + Math.sin(elapsed * 0.35 * b.speed + i) * 0.25;
          const targetY = b.oy + Math.cos(elapsed * 0.3 * b.speed + i * 1.3) * 0.22 - p * 0.6;

          b.vx += (targetX - b.x) * 0.05;
          b.vy += (targetY - b.y) * 0.05;

          if (hasHit) {
            const dx = b.x - hitPrismLocal.x;
            const dy = b.y - hitPrismLocal.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 2.2 && d2 > 0.001) {
              const d = Math.sqrt(d2);
              const f = Math.pow(1 - d / 1.48, 2) * 0.09;
              b.vx += (dx / d) * f;
              b.vy += (dy / d) * f;
            }
          }

          b.vx *= 0.86;
          b.vy *= 0.86;
          b.x += b.vx;
          b.y += b.vy;
          b.rx += dt * 0.35 * b.speed;
          b.ry += dt * 0.45 * b.speed;

          prismDummy.position.set(b.x, b.y, b.z);
          prismDummy.rotation.set(b.rx, b.ry, 0);
          prismDummy.scale.setScalar(b.scale);
          prismDummy.updateMatrix();
          prisms.setMatrixAt(i, prismDummy.matrix);
        }
        prisms.instanceMatrix.needsUpdate = true;
      }

      mats.ptMat.uniforms.uTime.value = elapsed;
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      const nextDpr = isSoftware ? 1 : Math.min(window.devicePixelRatio, 2);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(window.innerWidth, window.innerHeight);
      mats.ptMat.uniforms.uPixelRatio.value = nextDpr;
    };
    window.addEventListener("resize", onResize);

    const handleLost = (e) => {
      e.preventDefault();
      setContextLost(true);
      cancelAnimationFrame(rafId);
    };
    const handleRestored = () => {
      setContextLost(false);
      clock = new THREE.Clock();
      tick();
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", handleRestored);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(cursorIdleTimer);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", handleRestored);
      renderer.dispose();
      geos.ptGeo.dispose();
      geos.lineGeo.dispose();
      geos.prismGeo.dispose();
      mats.ptMat.dispose();
      mats.lineMat.dispose();
      mats.prismMat.dispose();
    };
  }, [variant]);

  return (
    <div
      ref={wrapRef}
      className="fixed inset-0 z-[2] pointer-events-none"
      data-testid="persistent-scene"
      style={{ opacity: 0 }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}
