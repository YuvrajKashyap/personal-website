"use client";

import { useEffect, useRef } from "react";

import { createFrameLoop } from "@/lib/performance/animation-runtime";

type World = Readonly<{
  orbit: number;
  size: number;
  /** Orbits per minute. */
  pace: number;
  phase: number;
  /** Tilt of this orbit's plane, radians, and where it crosses the ecliptic. */
  lean: number;
  node: number;
  tone: number;
  bands?: boolean;
  ring?: boolean;
  moon?: boolean;
}>;

const WORLDS: readonly World[] = [
  { orbit: 0.17, size: 3.4, pace: 10.5, phase: 0.4, lean: 0.1, node: 0.3, tone: 0 },
  { orbit: 0.29, size: 5, pace: 6.2, phase: 2.1, lean: -0.07, node: 1.7, tone: 1 },
  { orbit: 0.43, size: 6.4, pace: 3.8, phase: 4.4, lean: 0.12, node: 2.6, tone: 2, moon: true },
  { orbit: 0.7, size: 12.5, pace: 1.7, phase: 1.2, lean: -0.08, node: 4.1, tone: 3, bands: true, ring: true },
  { orbit: 0.92, size: 8, pace: 1.05, phase: 5.3, lean: 0.06, node: 5.2, tone: 4, bands: true },
];

const PALETTE = {
  dark: {
    sunCore: "255 250 232",
    sun: "255 206 130",
    orbit: "168 164 255",
    belt: "214 208 255",
    tones: ["226 214 255", "255 170 118", "104 214 236", "240 204 156", "132 156 255"],
    bandInk: "96 60 40",
    ring: "226 212 255",
    comet: "200 236 255",
    shade: "4 4 14",
    haze: "124 108 255",
  },
  light: {
    sunCore: "214 60 48",
    sun: "185 28 28",
    orbit: "127 29 29",
    belt: "127 29 29",
    tones: ["176 120 104", "196 96 70", "150 110 96", "206 150 110", "132 76 70"],
    bandInk: "110 40 34",
    ring: "150 70 62",
    comet: "150 54 54",
    shade: "247 239 227",
    haze: "196 110 96",
  },
} as const;

const ORBIT_STEPS = 96;
const TRAIL_STEPS = 16;
const BELT_COUNT = 260;
const BELT_INNER = 0.53;
const BELT_OUTER = 0.61;
/** Nearer things draw larger: the strength of the perspective. */
const PERSPECTIVE = 0.3;

/**
 * Every kind of mark in the picture. The GPU builds a separate program for
 * most of them the first time each is drawn, about 20 ms apiece, so drawing
 * them all for the first time in one frame froze a fast scroll for 300 ms.
 * They are drawn once ahead of time instead, one kind per frame.
 */
const PIECES = [
  "haze", "orbits", "belt", "trails", "corona", "rays", "star", "aura", "world",
  "bands", "night", "glint", "rings", "moon", "comet-tail", "comet-head", "edge",
] as const;
type Piece = (typeof PIECES)[number];

function makeInks(theme: keyof typeof PALETTE) {
  const palette = PALETTE[theme];
  const rocks: string[] = [];
  return {
    theme,
    orbits: [0.1, 0.22, 0.4].map(
      (alpha) => `rgb(${palette.orbit} / ${alpha * (theme === "dark" ? 1 : 0.8)})`,
    ),
    trails: palette.tones.map((tone) =>
      Array.from({ length: TRAIL_STEPS }, (_, index) => {
        const life = 1 - (index + 1) / TRAIL_STEPS;
        return `rgb(${tone} / ${(life * life * 0.6).toFixed(3)})`;
      }),
    ),
    rock(alpha: number) {
      // Preserve toFixed's rounding at half steps, as in the starfield.
      const scaled = alpha * 1000;
      const index = Math.round(scaled);
      if (Math.abs(scaled - index) > 0.499999) {
        return `rgb(${palette.belt} / ${alpha.toFixed(3)})`;
      }
      return (rocks[index] ??= `rgb(${palette.belt} / ${alpha.toFixed(3)})`);
    },
  };
}

/**
 * A working model solar system, seen from a low angle so it reads as a disc
 * receding into space rather than a diagram. A glowing star sits at the
 * centre; five shaded worlds ride inclined orbits and pass behind and in
 * front of it, one ringed and one with a moon; an asteroid belt turns between
 * them; a comet swings through on a long ellipse with its tail blown away
 * from the star. The whole system tips toward the cursor.
 *
 * It fades out toward its own edges, so no orbit ever ends on a hard line. Decorative only, paused off screen, and a
 * single still frame for reduced-motion users.
 */
export function Orrery() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!host || !canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = false;
    let lastTime = 0;
    let clock = 21;
    let tipX = 0;
    let tipY = 0;
    let targetTipX = 0;
    let targetTipY = 0;

    // The belt: a few hundred rocks, each with its own lane, height and pace.
    let seed = 4021;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const beltAngle = new Float32Array(BELT_COUNT);
    const beltRadius = new Float32Array(BELT_COUNT);
    const beltLift = new Float32Array(BELT_COUNT);
    const beltPace = new Float32Array(BELT_COUNT);
    const beltSize = new Float32Array(BELT_COUNT);
    for (let index = 0; index < BELT_COUNT; index += 1) {
      beltAngle[index] = random() * Math.PI * 2;
      beltRadius[index] = BELT_INNER + (BELT_OUTER - BELT_INNER) * (random() + random()) * 0.5;
      beltLift[index] = (random() - 0.5) * 0.022;
      beltPace[index] = 0.05 + random() * 0.03;
      beltSize[index] = 0.5 + random() * random() * 1.3;
    }

    // Camera state for the current frame, shared by every projection.
    let centerX = 0;
    let centerY = 0;
    let reach = 1;
    let cosYaw = 1;
    let sinYaw = 0;
    let cosElev = 1;
    let sinElev = 0;
    const point = { x: 0, y: 0, depth: 0, scale: 1 };
    // Draw list: [depth, kind, index]. kind 0 is the star, 1 a world, 2 the comet.
    const order: number[][] = Array.from({ length: WORLDS.length + 2 }, () => [0, 0, 0]);
    const worldX = new Float32Array(WORLDS.length);
    const worldY = new Float32Array(WORLDS.length);
    const worldScale = new Float32Array(WORLDS.length);
    const worldAngle = new Float32Array(WORLDS.length);

    let inks: ReturnType<typeof makeInks> | undefined;
    let haze: CanvasGradient | undefined;
    let body: CanvasGradient | undefined;
    let edge: CanvasGradient | undefined;
    let stillTheme: keyof typeof PALETTE | undefined;
    const readTheme = () =>
      document.documentElement.dataset.theme === "light" ? "light" : "dark";

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const nextWidth = Math.round(rect.width);
      const nextHeight = Math.round(rect.height);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (width === nextWidth && height === nextHeight && dpr === nextDpr) return;
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      if (width === 0 || height === 0) return;
      stillTheme = undefined;
      haze = body = edge = undefined;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    /** System coordinates (x across, y up, z toward the viewer) to the screen. */
    const project = (x: number, y: number, z: number) => {
      const xr = x * cosYaw - z * sinYaw;
      const zr = x * sinYaw + z * cosYaw;
      const depth = zr * cosElev + y * sinElev;
      const scale = 1 / (1 - depth * PERSPECTIVE);
      point.x = centerX + xr * reach * scale;
      point.y = centerY + (zr * sinElev - y * cosElev) * reach * scale;
      point.depth = depth;
      point.scale = scale;
      return point;
    };

    // The orbit shape never changes. Only the camera and the moving worlds do.
    const position = { x: 0, y: 0, z: 0 };
    const orbitPosition = (world: World, angle: number) => {
      position.x = Math.cos(angle) * world.orbit;
      position.y = Math.sin(angle - world.node) * world.orbit * Math.sin(world.lean);
      position.z = Math.sin(angle) * world.orbit;
      return position;
    };
    const onOrbit = (world: World, angle: number) => {
      const { x, y, z } = orbitPosition(world, angle);
      return project(x, y, z);
    };
    const orbits = WORLDS.map((world) => ({
      boundary: world.orbit * 0.33,
      samples: Array.from({ length: ORBIT_STEPS + 1 }, (_, step) => ({
        ...orbitPosition(world, (step / ORBIT_STEPS) * Math.PI * 2),
      })),
    }));
    // Reuse one orbit's projected coordinates across the three depth passes.
    const orbitX = new Float64Array(ORBIT_STEPS + 1);
    const orbitY = new Float64Array(ORBIT_STEPS + 1);
    const lane = new Uint8Array(ORBIT_STEPS + 1);

    /** Draws one frame, or only one kind of mark from it when `only` is set. */
    const render = (dt: number, only?: Piece) => {
      if (width === 0 || height === 0) return;
      const draws = (piece: Piece) => only === undefined || only === piece;
      const theme = readTheme();
      const palette = PALETTE[theme];
      if (inks?.theme !== theme) {
        inks = makeInks(theme);
        haze = body = undefined;
      }
      const { orbits: orbitInks, trails, rock } = inks;
      const dark = theme === "dark";
      const glowMode = dark ? "lighter" : "source-over";

      clock += dt;
      const follow = dt > 0 ? 1 - Math.exp(-dt * 3) : 1;
      tipX += (targetTipX - tipX) * follow;
      tipY += (targetTipY - tipY) * follow;
      const elevation = 0.37 + tipY * 0.18;
      const yaw = clock * 0.035 + tipX * 0.6;
      cosYaw = Math.cos(yaw);
      sinYaw = Math.sin(yaw);
      cosElev = Math.cos(elevation);
      sinElev = Math.sin(elevation);
      centerX = width / 2;
      centerY = height * 0.5;
      reach = Math.min(width * 0.43, height * 1.04);
      const unit = Math.max(0.62, Math.min(1.5, reach / 300));

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      context.lineCap = "round";

      // During warm-up, skip preparation as well as painting for all other marks.
      // A faint disc of haze in the plane of the system ties it to the nebula.
      if (draws("haze")) {
        context.save();
        context.translate(centerX, centerY);
        context.scale(1, sinElev * 1.25 + 0.06);
        context.globalCompositeOperation = glowMode;
        if (!haze) {
          haze = context.createRadialGradient(0, 0, reach * 0.06, 0, 0, reach * 1.08);
          haze.addColorStop(0, `rgb(${palette.sun} / ${dark ? 0.2 : 0.1})`);
          haze.addColorStop(0.3, `rgb(${palette.haze} / ${dark ? 0.1 : 0.06})`);
          haze.addColorStop(1, `rgb(${palette.haze} / 0)`);
        }
        context.fillStyle = haze;
        context.beginPath();
        context.arc(0, 0, reach * 1.08, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      context.globalCompositeOperation = "source-over";

      // Orbits. Each is drawn in three passes by depth, so the far side of an
      // orbit falls back and the near side comes forward.
      if (draws("orbits")) {
        context.lineWidth = 1;
        for (const { boundary, samples } of orbits) {
          for (let step = 0; step <= ORBIT_STEPS; step += 1) {
            const { x, y, z } = samples[step];
            const p = project(x, y, z);
            orbitX[step] = p.x;
            orbitY[step] = p.y;
            lane[step] = p.depth < -boundary ? 0 : p.depth < boundary ? 1 : 2;
          }
          for (let band = 0; band < 3; band += 1) {
            context.strokeStyle = orbitInks[band];
            context.beginPath();
            let drawing = false;
            for (let step = 0; step <= ORBIT_STEPS; step += 1) {
              const inBand = lane[step] === band;
              if (drawing) context.lineTo(orbitX[step], orbitY[step]);
              else if (inBand) context.moveTo(orbitX[step], orbitY[step]);
              drawing = inBand;
            }
            context.stroke();
          }
        }
      }

      // Asteroid belt.
      if (draws("belt")) {
        for (let index = 0; index < BELT_COUNT; index += 1) {
          const angle = beltAngle[index] + clock * beltPace[index];
          const radius = beltRadius[index];
          const p = project(Math.cos(angle) * radius, beltLift[index], Math.sin(angle) * radius);
          const near = (p.depth / radius + 1) * 0.5;
          const size = beltSize[index] * p.scale * unit;
          context.fillStyle = rock(0.14 + near * 0.5);
          context.fillRect(p.x - size * 0.5, p.y - size * 0.5, size, size);
        }
      }

      // Place the worlds, then sort everything by depth so the star, the
      // worlds and the comet overlap correctly.
      WORLDS.forEach((world, index) => {
        const angle = world.phase + (clock * world.pace * Math.PI * 2) / 60;
        const p = onOrbit(world, angle);
        worldX[index] = p.x;
        worldY[index] = p.y;
        worldScale[index] = p.scale;
        worldAngle[index] = angle;
        order[index + 1][0] = p.depth;
        order[index + 1][1] = 1;
        order[index + 1][2] = index;
      });
      order[0][0] = 0;
      order[0][1] = 0;
      order[0][2] = 0;

      // Comet: a long ellipse solved with a few Newton steps of Kepler's
      // equation, so it lingers far out and whips past the star.
      const semiMajor = 0.66;
      const eccentricity = 0.6;
      const mean = clock * 0.24 + 1.4;
      let anomaly = mean;
      for (let step = 0; step < 5; step += 1) {
        anomaly -=
          (anomaly - eccentricity * Math.sin(anomaly) - mean) /
          (1 - eccentricity * Math.cos(anomaly));
      }
      const cometPlaneX = semiMajor * (Math.cos(anomaly) - eccentricity);
      const cometPlaneZ = semiMajor * Math.sqrt(1 - eccentricity * eccentricity) * Math.sin(anomaly);
      const cometTurn = 2.3;
      const cometX = cometPlaneX * Math.cos(cometTurn) - cometPlaneZ * Math.sin(cometTurn);
      const cometZ = cometPlaneX * Math.sin(cometTurn) + cometPlaneZ * Math.cos(cometTurn);
      const comet = project(cometX, cometZ * 0.22, cometZ);
      const cometScreenX = comet.x;
      const cometScreenY = comet.y;
      const cometScale = comet.scale;
      const cometSlot = order[WORLDS.length + 1];
      cometSlot[0] = comet.depth;
      cometSlot[1] = 2;
      cometSlot[2] = 0;
      order.sort((a, b) => a[0] - b[0]);

      const sunRadius = 15 * unit;

      const drawSun = () => {
        context.globalCompositeOperation = glowMode;
        if (draws("corona")) {
          const flicker = 1 + Math.sin(clock * 2.1) * 0.03 + Math.sin(clock * 4.7) * 0.02;
          const corona = context.createRadialGradient(
            centerX,
            centerY,
            sunRadius * 0.6,
            centerX,
            centerY,
            sunRadius * 8.5 * flicker,
          );
          corona.addColorStop(0, `rgb(${palette.sun} / ${dark ? 0.62 : 0.3})`);
          corona.addColorStop(0.14, `rgb(${palette.sun} / ${dark ? 0.26 : 0.13})`);
          corona.addColorStop(0.42, `rgb(${palette.sun} / ${dark ? 0.07 : 0.04})`);
          corona.addColorStop(1, `rgb(${palette.sun} / 0)`);
          context.fillStyle = corona;
          context.beginPath();
          context.arc(centerX, centerY, sunRadius * 8.5 * flicker, 0, Math.PI * 2);
          context.fill();
        }

        // Tapered rays that breathe at their own rates.
        if (draws("rays")) {
          for (let ray = 0; ray < 18; ray += 1) {
            const angle = (ray / 18) * Math.PI * 2 + Math.sin(ray * 12.9898) * 0.25 + clock * 0.02;
            const length =
              sunRadius *
              Math.max(0.5, 1.5 + Math.sin(clock * 0.8 + ray * 2.4) + 0.6 * Math.sin(clock * 1.5 + ray * 5.1));
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const half = sunRadius * 0.12;
            const tipXAt = centerX + cos * (sunRadius + length);
            const tipYAt = centerY + sin * (sunRadius + length);
            const beam = context.createLinearGradient(
              centerX + cos * sunRadius * 0.9,
              centerY + sin * sunRadius * 0.9,
              tipXAt,
              tipYAt,
            );
            beam.addColorStop(0, `rgb(${palette.sun} / ${dark ? 0.34 : 0.16})`);
            beam.addColorStop(1, `rgb(${palette.sun} / 0)`);
            context.fillStyle = beam;
            context.beginPath();
            context.moveTo(centerX + cos * sunRadius * 0.9 - sin * half, centerY + sin * sunRadius * 0.9 + cos * half);
            context.lineTo(tipXAt, tipYAt);
            context.lineTo(centerX + cos * sunRadius * 0.9 + sin * half, centerY + sin * sunRadius * 0.9 - cos * half);
            context.closePath();
            context.fill();
          }
        }
        context.globalCompositeOperation = "source-over";

        if (draws("star")) {
          if (!body) {
            body = context.createRadialGradient(
              centerX - sunRadius * 0.2,
              centerY - sunRadius * 0.25,
              sunRadius * 0.05,
              centerX,
              centerY,
              sunRadius,
            );
            body.addColorStop(0, `rgb(${palette.sunCore})`);
            body.addColorStop(0.62, `rgb(${palette.sunCore})`);
            body.addColorStop(1, `rgb(${palette.sun})`);
          }
          context.fillStyle = body;
          context.beginPath();
          context.arc(centerX, centerY, sunRadius, 0, Math.PI * 2);
          context.fill();
        }
      };

      const drawRing = (x: number, y: number, radius: number, front: boolean) => {
        const start = front ? 0 : Math.PI;
        const end = front ? Math.PI : Math.PI * 2;
        // The rings lie in the plane of the system, so they share its tilt.
        const flatten = sinElev * 1.04 + 0.04;
        context.strokeStyle = `rgb(${palette.ring} / ${front ? 0.72 : 0.4})`;
        context.lineWidth = Math.max(1.2, radius * 0.26);
        context.beginPath();
        context.ellipse(x, y, radius * 1.92, radius * 1.92 * flatten, -0.16, start, end);
        context.stroke();
        context.strokeStyle = `rgb(${palette.ring} / ${front ? 0.4 : 0.22})`;
        context.lineWidth = Math.max(0.8, radius * 0.1);
        context.beginPath();
        context.ellipse(x, y, radius * 2.36, radius * 2.36 * flatten, -0.16, start, end);
        context.stroke();
      };

      const drawWorld = (index: number) => {
        const world = WORLDS[index];
        const x = worldX[index];
        const y = worldY[index];
        const radius = world.size * worldScale[index] * unit;
        const tone = palette.tones[world.tone];

        // Lit from the star: the bright limb faces it.
        const toSunX = centerX - x;
        const toSunY = centerY - y;
        const span = Math.hypot(toSunX, toSunY) + 0.001;
        const lightX = toSunX / span;
        const lightY = toSunY / span;

        if (dark && draws("aura")) {
          context.globalCompositeOperation = "lighter";
          const aura = context.createRadialGradient(x, y, radius * 0.8, x, y, radius * 2.6);
          aura.addColorStop(0, `rgb(${tone} / 0.2)`);
          aura.addColorStop(1, `rgb(${tone} / 0)`);
          context.fillStyle = aura;
          context.beginPath();
          context.arc(x, y, radius * 2.6, 0, Math.PI * 2);
          context.fill();
          context.globalCompositeOperation = "source-over";
        }

        if (world.ring && draws("rings")) drawRing(x, y, radius, false);

        if (draws("world")) {
          context.fillStyle = `rgb(${tone})`;
          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fill();
        }

        if (world.bands && draws("bands")) {
          context.save();
          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.clip();
          context.translate(x, y);
          context.rotate(-0.16);
          context.fillStyle = `rgb(${palette.bandInk} / 0.26)`;
          context.fillRect(-radius, -radius * 0.62, radius * 2, radius * 0.22);
          context.fillRect(-radius, -radius * 0.08, radius * 2, radius * 0.26);
          context.fillRect(-radius, radius * 0.46, radius * 2, radius * 0.16);
          context.fillStyle = "rgb(255 255 255 / 0.16)";
          context.fillRect(-radius, -radius * 0.32, radius * 2, radius * 0.14);
          context.fillRect(-radius, radius * 0.24, radius * 2, radius * 0.12);
          context.restore();
        }

        // Night side: darkness gathers on the limb facing away from the star.
        if (draws("night")) {
          const night = context.createRadialGradient(
            x + lightX * radius * 0.55,
            y + lightY * radius * 0.55,
            radius * 0.25,
            x,
            y,
            radius * 1.02,
          );
          night.addColorStop(0, `rgb(${palette.shade} / 0)`);
          night.addColorStop(0.5, `rgb(${palette.shade} / ${dark ? 0.22 : 0.08})`);
          night.addColorStop(1, `rgb(${palette.shade} / ${dark ? 0.94 : 0.5})`);
          context.fillStyle = night;
          context.beginPath();
          context.arc(x, y, radius * 1.01, 0, Math.PI * 2);
          context.fill();
        }

        // A specular glint where the starlight lands.
        if (draws("glint")) {
          const glint = context.createRadialGradient(
            x + lightX * radius * 0.5,
            y + lightY * radius * 0.5,
            0,
            x + lightX * radius * 0.5,
            y + lightY * radius * 0.5,
            radius * 0.7,
          );
          glint.addColorStop(0, `rgb(255 255 255 / ${dark ? 0.5 : 0.36})`);
          glint.addColorStop(1, "rgb(255 255 255 / 0)");
          context.fillStyle = glint;
          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fill();
        }

        if (world.ring && draws("rings")) drawRing(x, y, radius, true);

        if (world.moon && draws("moon")) {
          const swing = clock * 1.7;
          const moonX = x + Math.cos(swing) * radius * 2.7;
          const moonY = y + Math.sin(swing) * radius * 2.7 * (sinElev + 0.08);
          context.fillStyle = `rgb(${palette.belt} / 0.9)`;
          context.beginPath();
          context.arc(moonX, moonY, Math.max(1.1, radius * 0.24), 0, Math.PI * 2);
          context.fill();
        }
      };

      const drawTrail = (index: number) => {
        // A bright arc trailing each world shows which way it is travelling.
        const world = WORLDS[index];
        const sweep = Math.min(1.1, 0.34 / world.orbit + 0.2);
        let fromX = worldX[index];
        let fromY = worldY[index];
        for (let step = 1; step <= TRAIL_STEPS; step += 1) {
          const p = onOrbit(world, worldAngle[index] - (step / TRAIL_STEPS) * sweep);
          const life = 1 - step / TRAIL_STEPS;
          context.strokeStyle = trails[world.tone][step - 1];
          context.lineWidth = 0.7 + life * 1.3;
          context.beginPath();
          context.moveTo(fromX, fromY);
          context.lineTo(p.x, p.y);
          context.stroke();
          fromX = p.x;
          fromY = p.y;
        }
      };

      const drawComet = () => {
        const awayX = cometScreenX - centerX;
        const awayY = cometScreenY - centerY;
        const distance = Math.hypot(awayX, awayY) + 0.001;
        // The tail always points away from the star and grows as it nears.
        const heat = Math.min(1, (reach * 0.3) / distance);
        const length = reach * (0.1 + 0.3 * heat);
        const tailX = cometScreenX + (awayX / distance) * length;
        const tailY = cometScreenY + (awayY / distance) * length;
        context.globalCompositeOperation = glowMode;
        if (draws("comet-tail")) {
          for (let strand = 0; strand < 2; strand += 1) {
            const tail = context.createLinearGradient(cometScreenX, cometScreenY, tailX, tailY);
            tail.addColorStop(0, `rgb(${palette.comet} / ${(strand === 0 ? 0.22 : 0.7) * (0.45 + heat * 0.55)})`);
            tail.addColorStop(1, `rgb(${palette.comet} / 0)`);
            context.strokeStyle = tail;
            context.lineWidth = (strand === 0 ? 5 : 1.4) * cometScale * unit;
            context.beginPath();
            context.moveTo(cometScreenX, cometScreenY);
            context.lineTo(tailX, tailY);
            context.stroke();
          }
        }
        if (draws("comet-head")) {
          const head = context.createRadialGradient(
            cometScreenX,
            cometScreenY,
            0,
            cometScreenX,
            cometScreenY,
            7 * cometScale * unit,
          );
          head.addColorStop(0, `rgb(${dark ? "255 255 255" : palette.comet} / 0.95)`);
          head.addColorStop(0.3, `rgb(${palette.comet} / 0.5)`);
          head.addColorStop(1, `rgb(${palette.comet} / 0)`);
          context.fillStyle = head;
          context.beginPath();
          context.arc(cometScreenX, cometScreenY, 7 * cometScale * unit, 0, Math.PI * 2);
          context.fill();
        }
        context.globalCompositeOperation = "source-over";
      };

      if (draws("trails")) {
        for (let index = 0; index < WORLDS.length; index += 1) drawTrail(index);
      }
      context.lineWidth = 1;

      for (const slot of order) {
        if (slot[1] === 0) drawSun();
        else if (slot[1] === 1) drawWorld(slot[2]);
        else drawComet();
      }

      if (!draws("edge")) return;
      // Fade the whole picture out toward the edges of the canvas, so no
      // orbit can end on a hard line. Done here rather than with a CSS mask:
      // masking a canvas that repaints every frame makes the browser
      // re-composite it off screen each time.
      context.save();
      context.globalCompositeOperation = "destination-in";
      context.translate(centerX, centerY);
      context.scale(width / 2, height / 2);
      if (!edge) {
        edge = context.createRadialGradient(0, 0, 0.6, 0, 0, 1);
        edge.addColorStop(0, "rgb(0 0 0 / 1)");
        edge.addColorStop(1, "rgb(0 0 0 / 0)");
      }
      context.fillStyle = edge;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
    };

    const loop = createFrameLoop(
      (callback) => window.requestAnimationFrame(callback),
      (frame) => window.cancelAnimationFrame(frame),
      (time) => {
        const dt = lastTime === 0 ? 0.016 : Math.min(0.05, (time - lastTime) / 1000);
        lastTime = time;
        render(dt);
        return visible && !document.hidden && !reducedMotion.matches;
      },
    );

    // Warm-up: right after load, draw one kind of mark per frame while the
    // model is still off screen. The clock and tilt are left untouched, so the
    // first visible frame is the same one it would have been. Frames also park
    // the warm-up in a background tab, where nothing reaches the GPU.
    let warmed = 0;
    let warmFrame = 0;
    const stopWarmUp = () => window.cancelAnimationFrame(warmFrame);
    const warmUp = () => {
      stopWarmUp();
      if (document.hidden || reducedMotion.matches || visible || warmed >= PIECES.length) return;
      warmFrame = window.requestAnimationFrame(() => {
        render(0, PIECES[warmed]);
        tipX = 0;
        tipY = 0;
        warmed += 1;
        warmUp();
      });
    };

    const wake = () => {
      if (document.hidden) {
        loop.stop();
        stopWarmUp();
        return;
      }
      if (reducedMotion.matches) {
        loop.stop();
        stopWarmUp();
        // A warm-up pass clears the canvas and paints only one piece.
        // Keep a complete still frame even while the orrery is off screen.
        const theme = readTheme();
        if (width && height && stillTheme !== theme) {
          render(0);
          stillTheme = theme;
          warmed = PIECES.length;
        }
        return;
      }
      stillTheme = undefined;
      if (!visible) {
        loop.stop();
      } else if (!loop.isRunning()) {
        lastTime = 0;
        loop.start();
      }
    };

    const onVisibilityChange = () => {
      wake();
      if (!document.hidden && document.readyState === "complete") warmUp();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      targetTipX = event.clientX / window.innerWidth - 0.5;
      targetTipY = event.clientY / window.innerHeight - 0.5;
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      wake();
    });
    const intersectionObserver = new IntersectionObserver((entries) => {
      visible = entries.at(-1)?.isIntersecting ?? false;
      if (visible) {
        // The first real frame draws every kind of mark itself.
        stopWarmUp();
        warmed = PIECES.length;
      }
      wake();
    });
    const themeObserver = new MutationObserver(wake);

    resize();
    wake();
    resizeObserver.observe(host);
    intersectionObserver.observe(host);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", wake);
    if (document.readyState === "complete") warmUp();
    else window.addEventListener("load", warmUp, { once: true });

    return () => {
      loop.stop();
      stopWarmUp();
      window.removeEventListener("load", warmUp);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", wake);
    };
  }, []);

  return (
    <div ref={hostRef} className="celestial orrery" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
