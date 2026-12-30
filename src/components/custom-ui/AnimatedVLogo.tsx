"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";

const LOGICAL_WIDTH = 533;
const LOGICAL_HEIGHT = 901;
const PADDING = 48; // Extra room inside the canvas so the live glow never clips

interface SpineNode {
  x: number;
  y: number;
  w: number;
}

interface SpineSample extends SpineNode {
  s: number;
  nx: number;
  ny: number;
}

interface BristleRun {
  points: { x: number; y: number; s: number }[];
  startS: number;
  endS: number;
}

interface Bristle {
  width: number;
  runs: BristleRun[];
}

// Parametric spine derived mathematically from the V mark proportions (533 x 901).
const SPINE_NODES: SpineNode[] = [
  { x: 92, y: 202, w: 46 },
  { x: 95, y: 218, w: 86 },
  { x: 97, y: 252, w: 106 },
  { x: 94, y: 312, w: 108 },
  { x: 82, y: 392, w: 112 },
  { x: 69, y: 486, w: 115 },
  { x: 61, y: 586, w: 110 },
  { x: 56, y: 690, w: 104 },
  { x: 59, y: 785, w: 94 },
  { x: 82, y: 854, w: 80 },
  { x: 115, y: 848, w: 66 },
  { x: 150, y: 790, w: 54 },
  { x: 179, y: 720, w: 52 },
  { x: 207, y: 645, w: 58 },
  { x: 237, y: 565, w: 72 },
  { x: 268, y: 480, w: 86 },
  { x: 304, y: 395, w: 92 },
  { x: 347, y: 308, w: 88 },
  { x: 394, y: 222, w: 80 },
  { x: 438, y: 142, w: 74 },
  { x: 477, y: 74, w: 58 },
  { x: 505, y: 30, w: 32 },
  { x: 520, y: 10, w: 10 },
];

const GRADIENT_STOPS: {
  stop: number;
  color: string;
  rgb: [number, number, number];
}[] = [
  { stop: 0.0, color: "#ac24a5", rgb: [172, 36, 165] },
  { stop: 0.22, color: "#d8349b", rgb: [216, 52, 155] },
  { stop: 0.4, color: "#f94192", rgb: [249, 65, 146] },
  { stop: 0.56, color: "#fe5b86", rgb: [254, 91, 134] },
  { stop: 0.71, color: "#fc946c", rgb: [252, 148, 108] },
  { stop: 0.86, color: "#fabe59", rgb: [250, 190, 89] },
  { stop: 1.0, color: "#f7ff3c", rgb: [247, 255, 60] },
];

// Deterministic hash so dry-brush bristles stay stable across every frame.
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Uniform Catmull-Rom spline sampler parameterized by normalized arc-length s ∈ [0, 1].
function sampleSpline(pts: SpineNode[], perSeg = 12): SpineSample[] {
  const raw: SpineNode[] = [];
  const catmull = (
    p0: number,
    p1: number,
    p2: number,
    p3: number,
    t: number,
  ) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  };

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg;
      raw.push({
        x: catmull(p0.x, p1.x, p2.x, p3.x, t),
        y: catmull(p0.y, p1.y, p2.y, p3.y, t),
        w: Math.max(4, catmull(p0.w, p1.w, p2.w, p3.w, t)),
      });
    }
  }
  raw.push(pts[pts.length - 1]);

  let total = 0;
  const dists = [0];
  for (let i = 1; i < raw.length; i++) {
    total += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
    dists.push(total);
  }

  return raw.map((p, i) => {
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    return {
      ...p,
      s: dists[i] / (total || 1),
      nx: -dy / len,
      ny: dx / len,
    };
  });
}

// Builds procedural dry-brush bristle runs along the V spine.
function buildBristles(samples: SpineSample[], count = 64): Bristle[] {
  const bristles: Bristle[] = [];

  for (let b = 0; b < count; b++) {
    const u = b / (count - 1);
    const lat = (u - 0.5) * 0.98;
    const edge = Math.abs(lat) / 0.49;
    const r1 = hash(b * 3 + 1);
    const r2 = hash(b * 3 + 2);
    const r3 = hash(b * 3 + 3);
    const isOuter = edge > 0.52;
    const width = isOuter ? 2.2 + r1 * 3.8 : 6.0 + r1 * 4.5;

    const runs: BristleRun[] = [];
    let current: { x: number; y: number; s: number }[] = [];

    for (const p of samples) {
      const s = p.s;
      const gapNoise =
        Math.sin(s * (28 + r2 * 30) + r3 * Math.PI * 2) +
        0.55 * Math.sin(s * (67 + r1 * 23) + b * 2.1);

      const leftLegInnerDry =
        lat > 0.12 &&
        s > 0.17 &&
        s < 0.47 &&
        gapNoise > 0.12 + (0.49 - lat) * 0.8;
      const leftLegOuterSpeck =
        lat < -0.34 && s > 0.25 && s < 0.46 && gapNoise > 0.35;
      const vertexDry = lat < -0.1 && s > 0.42 && s < 0.52 && gapNoise > 0.3;
      const rightLegDry =
        lat > 0.16 && s > 0.58 && gapNoise > (1 - s) * 2.0 + 0.1;
      const rightTipFeather =
        isOuter && s > 0.78 && gapNoise > (1 - s) * 3.2 - 0.4;

      if (
        leftLegInnerDry ||
        leftLegOuterSpeck ||
        vertexDry ||
        rightLegDry ||
        rightTipFeather
      ) {
        if (current.length > 1) {
          runs.push({
            points: current,
            startS: current[0].s,
            endS: current[current.length - 1].s,
          });
        }
        current = [];
        continue;
      }

      const wobble = Math.sin(s * 22 + b * 1.1) * (isOuter ? 2.6 : 0.9);
      const offset = lat * p.w + wobble;
      current.push({
        x: p.x + p.nx * offset,
        y: p.y + p.ny * offset,
        s,
      });
    }

    if (current.length > 1) {
      runs.push({
        points: current,
        startS: current[0].s,
        endS: current[current.length - 1].s,
      });
    }

    if (runs.length > 0) {
      bristles.push({ width, runs });
    }
  }

  return bristles;
}

// Precompute spine and procedural bristles once at module scope.
const SAMPLES = sampleSpline(SPINE_NODES, 12);
const BRISTLES = buildBristles(SAMPLES, 64);

// Interpolates the exact gradient color at a given (x, y) point.
function sampleGradientRGB(x: number, y: number): [number, number, number] {
  const gx1 = 60;
  const gy1 = 885;
  const gx2 = 435;
  const gy2 = 185;
  const dx = gx2 - gx1;
  const dy = gy2 - gy1;
  const t = Math.max(
    0,
    Math.min(1, ((x - gx1) * dx + (y - gy1) * dy) / (dx * dx + dy * dy)),
  );

  for (let i = 0; i < GRADIENT_STOPS.length - 1; i++) {
    const a = GRADIENT_STOPS[i];
    const b = GRADIENT_STOPS[i + 1];
    if (t >= a.stop && t <= b.stop) {
      const k = (t - a.stop) / (b.stop - a.stop || 1);
      return [
        Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * k),
        Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * k),
        Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * k),
      ];
    }
  }
  return GRADIENT_STOPS[GRADIENT_STOPS.length - 1].rgb;
}

function getSampleAt(s: number): SpineSample {
  const clamped = Math.max(0, Math.min(1, s));
  for (let i = 0; i < SAMPLES.length - 1; i++) {
    const a = SAMPLES[i];
    const b = SAMPLES[i + 1];
    if (clamped >= a.s && clamped <= b.s) {
      const k = (clamped - a.s) / (b.s - a.s || 1);
      return {
        x: a.x + (b.x - a.x) * k,
        y: a.y + (b.y - a.y) * k,
        w: a.w + (b.w - a.w) * k,
        s: clamped,
        nx: a.nx + (b.nx - a.nx) * k,
        ny: a.ny + (b.ny - a.ny) * k,
      };
    }
  }
  return SAMPLES[SAMPLES.length - 1];
}

// Draws the creamy core polygon + procedural dry-brush bristles up to progress ∈ [0, 1].
function paintV(
  ctx: CanvasRenderingContext2D,
  grad: CanvasGradient,
  progress: number,
  glow: number,
  tipAlpha: number,
) {
  const totalW = LOGICAL_WIDTH + PADDING * 2;
  const totalH = LOGICAL_HEIGHT + PADDING * 2;
  ctx.clearRect(0, 0, totalW, totalH);

  if (progress <= 0.002) {
    return;
  }

  const tip = getSampleAt(progress);
  const [tr, tg, tb] = sampleGradientRGB(tip.x, tip.y);

  // Subtle ambient glow aura synced with the live drawing tip color.
  const drawStrokePass = () => {
    // 1. Smooth filled core body up to `progress`
    const slice: SpineSample[] = [];
    for (const p of SAMPLES) {
      if (p.s <= progress) {
        slice.push(p);
      } else {
        break;
      }
    }
    if (slice.length === 0 || slice[slice.length - 1].s < progress) {
      slice.push(tip);
    }

    if (slice.length > 1) {
      ctx.fillStyle = grad;
      ctx.beginPath();
      for (let i = 0; i < slice.length; i++) {
        const p = slice[i];
        const coreL = -0.34 * p.w;
        const px = p.x + p.nx * coreL;
        const py = p.y + p.ny * coreL;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      for (let i = slice.length - 1; i >= 0; i--) {
        const p = slice[i];
        const coreR =
          p.s < 0.42 ? 0.28 * p.w
          : p.s < 0.56 ? 0.34 * p.w
          : 0.32 * p.w;
        ctx.lineTo(p.x + p.nx * coreR, p.y + p.ny * coreR);
      }
      ctx.closePath();
      ctx.fill();
    }

    // 2. Procedural dry-brush bristles drawn progressively to `progress`
    ctx.strokeStyle = grad;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const bristle of BRISTLES) {
      ctx.lineWidth = bristle.width;
      ctx.beginPath();
      let hasSegment = false;

      for (const run of bristle.runs) {
        if (run.startS > progress) {
          break;
        }
        const pts = run.points;
        let started = false;
        for (let i = 0; i < pts.length; i++) {
          const curr = pts[i];
          if (curr.s <= progress) {
            if (!started) {
              ctx.moveTo(curr.x, curr.y);
              started = true;
            } else {
              ctx.lineTo(curr.x, curr.y);
            }
            hasSegment = true;
          } else if (i > 0 && started) {
            const prev = pts[i - 1];
            const k = (progress - prev.s) / (curr.s - prev.s || 1);
            ctx.lineTo(
              prev.x + (curr.x - prev.x) * k,
              prev.y + (curr.y - prev.y) * k,
            );
            break;
          }
        }
      }

      if (hasSegment) {
        ctx.stroke();
      }
    }
  };

  ctx.save();
  ctx.translate(PADDING, PADDING);

  // Outer glow halo while the V is actively being written (fades to 0 at rest).
  // Uses a single smooth spine pass so glow stays silky-smooth at 60/120fps.
  if (glow > 0.01) {
    const glowSlice: SpineSample[] = [];
    for (const p of SAMPLES) {
      if (p.s <= progress) {
        glowSlice.push(p);
      } else {
        break;
      }
    }
    if (
      glowSlice.length === 0 ||
      glowSlice[glowSlice.length - 1].s < progress
    ) {
      glowSlice.push(tip);
    }

    if (glowSlice.length > 1) {
      ctx.save();
      ctx.shadowColor = `rgba(${tr}, ${tg}, ${tb}, ${(glow * 0.82).toFixed(3)})`;
      ctx.shadowBlur = 42 * glow;
      ctx.fillStyle = grad;
      ctx.beginPath();
      for (let i = 0; i < glowSlice.length; i++) {
        const p = glowSlice[i];
        ctx.lineTo(p.x + p.nx * (-0.34 * p.w), p.y + p.ny * (-0.34 * p.w));
      }
      for (let i = glowSlice.length - 1; i >= 0; i--) {
        const p = glowSlice[i];
        const coreR =
          p.s < 0.42 ? 0.28 * p.w
          : p.s < 0.56 ? 0.34 * p.w
          : 0.32 * p.w;
        ctx.lineTo(p.x + p.nx * coreR, p.y + p.ny * coreR);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Crisp primary brush stroke pass.
  drawStrokePass();

  // Live glowing brush nib riding the exact head of the stroke while writing.
  if (tipAlpha > 0.01) {
    const nibRadius = 56 + 18 * glow;
    const nibGrad = ctx.createRadialGradient(
      tip.x,
      tip.y,
      2,
      tip.x,
      tip.y,
      nibRadius,
    );
    nibGrad.addColorStop(
      0,
      `rgba(255, 255, 255, ${(tipAlpha * 0.92).toFixed(3)})`,
    );
    nibGrad.addColorStop(
      0.28,
      `rgba(${tr}, ${tg}, ${tb}, ${(tipAlpha * 0.85).toFixed(3)})`,
    );
    nibGrad.addColorStop(1, `rgba(${tr}, ${tg}, ${tb}, 0)`);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = nibGrad;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, nibRadius, 0, Math.PI * 2);
    ctx.fill();

    // Small glowing paint flecks trailing just behind the moving brush tip.
    for (let i = 0; i < 6; i++) {
      const lag = 0.015 + i * 0.014;
      const s = progress - lag;
      if (s <= 0) {
        continue;
      }
      const p = getSampleAt(s);
      const spread =
        (hash(i * 19 + Math.floor(progress * 60)) - 0.5) * p.w * 0.95;
      const fx = p.x + p.nx * spread;
      const fy = p.y + p.ny * spread;
      const [fr, fg, fb] = sampleGradientRGB(fx, fy);
      const alpha = tipAlpha * (1 - i / 6) * 0.65;
      ctx.fillStyle = `rgba(${fr}, ${fg}, ${fb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 4 + hash(i * 7) * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

type AnimatedVLogoProps = {
  className?: string;
  /** Starts the brush-painting animation when true (e.g. after ShapeHero settles). */
  play?: boolean;
};

const AnimatedVLogo = ({ className, play = true }: AnimatedVLogoProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    // Match physical pixel density so every brush bristle stays crisp on Retina displays.
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const totalW = LOGICAL_WIDTH + PADDING * 2;
    const totalH = LOGICAL_HEIGHT + PADDING * 2;
    canvas.width = Math.round(totalW * dpr);
    canvas.height = Math.round(totalH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const grad = ctx.createLinearGradient(60, 885, 435, 185);
    for (const stop of GRADIENT_STOPS) {
      grad.addColorStop(stop.stop, stop.color);
    }

    if (!play) {
      ctx.clearRect(0, 0, totalW, totalH);
      return;
    }

    if (hasPlayedRef.current) {
      paintV(ctx, grad, 1, 0, 0);
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      hasPlayedRef.current = true;
      paintV(ctx, grad, 1, 0, 0);
      return;
    }

    const state = { progress: 0, glow: 0, tipAlpha: 0 };
    const renderFrame = () => {
      paintV(ctx, grad, state.progress, state.glow, state.tipAlpha);
    };

    const tweenCtx = gsap.context(() => {
      const tl = gsap.timeline({
        delay: 0.35,
        onUpdate: renderFrame,
        onComplete: () => {
          hasPlayedRef.current = true;
          paintV(ctx, grad, 1, 0, 0);
        },
      });

      // 1. Paint the V left-to-bottom-to-right over 1.5s like handwriting.
      tl.to(
        state,
        {
          progress: 1,
          duration: 1.5,
          ease: "power2.inOut",
        },
        0,
      )
        // 2. Bloom the glow & bright brush nib while painting.
        .to(
          state,
          {
            glow: 1,
            tipAlpha: 1,
            duration: 0.25,
            ease: "power2.out",
          },
          0,
        )
        // 3. Fade the nib and glow softly away so the pure-math V settles cleanly.
        .to(
          state,
          {
            tipAlpha: 0,
            duration: 0.35,
            ease: "power2.in",
          },
          1.25,
        )
        .to(
          state,
          {
            glow: 0,
            duration: 0.55,
            ease: "power2.inOut",
          },
          1.35,
        );
    });

    return () => tweenCtx.revert();
  }, [play]);

  return (
    <div className={className ? `relative ${className}` : "relative"}>
      <canvas
        aria-label="VibeCoding logo"
        className="pointer-events-none absolute block select-none"
        ref={canvasRef}
        role="img"
        style={{
          width: `${((LOGICAL_WIDTH + PADDING * 2) / LOGICAL_WIDTH) * 100}%`,
          height: `${((LOGICAL_HEIGHT + PADDING * 2) / LOGICAL_HEIGHT) * 100}%`,
          left: `${(-PADDING / LOGICAL_WIDTH) * 100}%`,
          top: `${(-PADDING / LOGICAL_HEIGHT) * 100}%`,
        }}
      />
    </div>
  );
};

export default AnimatedVLogo;
