/**
 * Bakes the ivory hero's footage. In light mode the hero used to recolour the
 * dark footage live: a six-step CSS filter and a multiply blend on the video,
 * over a poster treated the same way, for every frame. The result never
 * varies, so this works it out once, into a plain opaque video and poster.
 *
 * Run it again after replacing the hero video or poster, or changing any of
 * the numbers below:  node scripts/assets/bake-light-hero.mjs
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const media = resolve(root, "public/media/hero");
const source = resolve(
  root,
  "assets/source/hero/animation-candidates/singularity-loop-candidate-03-kling-repaired-15s.mp4",
);

/** The page colour under the footage, and how strongly each layer sits on it. */
const PAPER = [0xff, 0xf8, 0xec].map((channel) => channel / 255);
const POSTER_OPACITY = 0.66;
const VIDEO_OPACITY = 0.72;

// invert(1) sepia(0.54) saturate(1.55) hue-rotate(322deg) brightness(1.08)
// contrast(0.92), as the Filter Effects spec defines them.
const mix = (matrix) => ([r, g, b]) => matrix.map(([x, y, z]) => x * r + y * g + z * b);
const each = (change) => (rgb) => rgb.map(change);
const sepia = 1 - 0.54;
const saturate = 1.55;
const cos = Math.cos((322 * Math.PI) / 180);
const sin = Math.sin((322 * Math.PI) / 180);
const steps = [
  each((value) => 1 - value),
  mix([
    [0.393 + 0.607 * sepia, 0.769 - 0.769 * sepia, 0.189 - 0.189 * sepia],
    [0.349 - 0.349 * sepia, 0.686 + 0.314 * sepia, 0.168 - 0.168 * sepia],
    [0.272 - 0.272 * sepia, 0.534 - 0.534 * sepia, 0.131 + 0.869 * sepia],
  ]),
  mix([
    [0.213 + 0.787 * saturate, 0.715 - 0.715 * saturate, 0.072 - 0.072 * saturate],
    [0.213 - 0.213 * saturate, 0.715 + 0.285 * saturate, 0.072 - 0.072 * saturate],
    [0.213 - 0.213 * saturate, 0.715 - 0.715 * saturate, 0.072 + 0.928 * saturate],
  ]),
  mix([
    [0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928],
    [0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283],
    [0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072],
  ]),
  each((value) => value * 1.08),
  each((value) => value * 0.92 + 0.04),
];
const filter = (rgb) =>
  steps.reduce((color, step) => step(color).map((v) => Math.min(1, Math.max(0, v))), rgb);
/** What multiplying by a treated layer at `opacity` does to the layer below. */
const tint = (rgb, opacity) => filter(rgb).map((value) => 1 - opacity + opacity * value);

const work = mkdtempSync(join(tmpdir(), "light-hero-"));

function ffmpeg(args) {
  const result = spawnSync("ffmpeg", ["-y", "-v", "error", ...args], { stdio: "inherit" });
  if (result.status !== 0) throw new Error("ffmpeg failed");
}

try {
  // The still: the poster, treated, on paper.
  const poster = await sharp(join(media, "singularity-poster.webp"))
    .resize(1920, 1080, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer();
  const still = Buffer.alloc(poster.length);
  for (let at = 0; at < poster.length; at += 3) {
    tint([poster[at] / 255, poster[at + 1] / 255, poster[at + 2] / 255], POSTER_OPACITY).forEach(
      (value, channel) => {
        still[at + channel] = Math.round(255 * value * PAPER[channel]);
      },
    );
  }
  const image = sharp(still, { raw: { width: 1920, height: 1080, channels: 3 } });
  await image.clone().webp({ quality: 92, smartSubsample: true }).toFile(join(media, "singularity-poster-light.webp"));
  await image.clone().png().toFile(join(work, "still.png"));

  // The footage: each frame, treated, multiplied onto the still.
  const size = 65;
  const table = [`LUT_3D_SIZE ${size}`];
  for (let b = 0; b < size; b += 1)
    for (let g = 0; g < size; g += 1)
      for (let r = 0; r < size; r += 1)
        table.push(
          tint([r, g, b].map((value) => value / (size - 1)), VIDEO_OPACITY)
            .map((value) => value.toFixed(6))
            .join(" "),
        );
  writeFileSync(join(work, "tint.cube"), table.join("\n"));

  const cube = join(work, "tint.cube").replaceAll("\\", "/").replace(":", "\\:");
  const graph = [
    "[0:v]scale=1920:1080:force_original_aspect_ratio=increase:in_color_matrix=bt709,crop=1920:1080,fps=24,format=gbrp12",
    `lut3d=file='${cube}':interp=tetrahedral[tinted]`,
  ].join(",");
  const encode = (args) =>
    ffmpeg([
      "-i", source,
      "-loop", "1", "-i", join(work, "still.png"),
      "-filter_complex",
      `${graph};[1:v]format=gbrp12[still];[tinted][still]blend=all_mode=multiply:shortest=1,` +
        "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1[out]",
      "-map", "[out]", "-an", "-t", "15",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
      ...args,
    ]);
  encode([
    "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "24", "-row-mt", "1", "-tile-columns", "2",
    "-deadline", "good", "-cpu-used", "2",
    join(media, "singularity-loop-light.webm"),
  ]);
  encode([
    "-c:v", "libx264", "-profile:v", "high", "-level:v", "4.1", "-preset", "slow", "-crf", "18",
    "-movflags", "+faststart",
    join(media, "singularity-loop-light.mp4"),
  ]);
} finally {
  rmSync(work, { recursive: true, force: true });
}
