import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { bakeNebula, NEBULA_PALETTES } from "../../src/components/effects/cosmos-scene.ts";

const output = new URL("../../public/media/sky/", import.meta.url);
await mkdir(output, { recursive: true });
const size = 448;
for (const [index, seed] of [11, 47, 83].entries()) {
  const themes = ["dark", "light"];
  const pixels = bakeNebula(seed, size, themes.map(theme => NEBULA_PALETTES[theme][index]));
  for (const [i, theme] of themes.entries()) {
    const file = fileURLToPath(new URL(`nebula-${seed}-${theme}.webp`, output));
    await sharp(pixels[i], { raw: { width: size, height: size, channels: 4 } })
      .webp({ lossless: true, effort: 6 })
      .toFile(file);
    const decoded = await sharp(file).raw().toBuffer();
    // Lossless WebP can discard RGB where alpha is zero.
    const source = pixels[i];
    for (let offset = 0; offset < decoded.length; offset += 4) {
      const alpha = source[offset + 3];
      for (let channel = alpha === 0 ? 3 : 0; channel < 4; channel++) {
        if (source[offset + channel] !== decoded[offset + channel]) {
          throw new Error(`Pixel mismatch in ${file} at ${offset / 4}`);
        }
      }
    }
  }
}
