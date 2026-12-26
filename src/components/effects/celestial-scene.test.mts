import assert from "node:assert/strict";
import * as modules from "node:module";
import test from "node:test";

const noise = await import(new URL("./cosmos-scene.ts", import.meta.url).href) as typeof import("./cosmos-scene");

// Node's TypeScript runner doesn't resolve the app's @/ imports.
const resolve: modules.ResolveHook = (name, context, next) => {
  if (name.startsWith("@/components/effects/")) {
    return next(new URL(`./${name.split("/").at(-1)}.ts`, import.meta.url).href, context);
  }
  return next(name, context);
};
assert("registerHooks" in modules && typeof modules.registerHooks === "function");
const hooks = modules.registerHooks({ resolve });
const scene = await import(new URL("./celestial-scene.ts", import.meta.url).href) as typeof import("./celestial-scene");
const { runBake, bakeTransfers } = await import(new URL("./bake-jobs.ts", import.meta.url).href) as typeof import("./bake-jobs");
hooks.deregister();

test("row sampling matches individual noise samples across lattice and wrap boundaries", () => {
  for (const [seed, span, scale, offset] of [[31, 5.2, 1, 3], [31, 5.2, 3, 40], [7, 3.4, 1, 3]]) {
    const sample = noise.createNoise(seed);
    const xs = Float64Array.from({ length: 1024 }, (_, i) => (i / 512 - 1) * span * scale + offset);
    const row = noise.createNoiseRow(seed, xs);
    for (const y of [-256.5, 0, 16.25, 24, 60.95, 255.99, 256]) {
      assert.deepEqual(row(y), xs.map(x => sample(x, y)));
    }
  }
});

test("each world arrives with the same pixels as its first live turn, with no extra buffers", () => {
  for (const theme of ["dark", "light"] as const) {
    for (const kind of ["giant", "moon", "ice", "ember", "jade"] as const) {
      const bake = runBake({ type: "world", kind, theme, size: 64, radius: 0.47 });
      const expected = bake.data.map((channel, i) => i % 4 === 3 ? channel : 0);
      scene.createWorldPainter(kind, theme, bake)(expected, 0.08);
      const transfer = bakeTransfers(bake);
      assert.equal(transfer.length, 7);
      const received = structuredClone(bake, { transfer });
      assert.ok(received.data.every((channel, i) => channel === expected[i]), `${theme} ${kind}`);
    }
  }
});

test("the page displays the supplied first frame and can repaint any turn without a worker", () => {
  const size = 32;
  const bake = scene.bakeWorld("moon", "dark", size, 0.47);
  // Mark the supplied frame so a redundant repaint is observable.
  bake.data[bake.pixel[0]] ^= 255;
  const initial = bake.data.slice();
  let displayed = new Uint8ClampedArray(0);
  const canvas = {
    width: size,
    getContext: () => ({
      createImageData: () => ({ data: new Uint8ClampedArray(size * size * 4) }),
      putImageData: (image: ImageData) => { displayed = image.data.slice(); },
    }),
  } as unknown as HTMLCanvasElement;
  const world = scene.createWorld(canvas, "moon", "dark", bake);
  assert.ok(world);
  world.draw(0.08);
  assert.deepEqual(displayed, initial);

  const expected = initial.slice();
  scene.createWorldPainter("moon", "dark", bake)(expected, 0.25);
  world.draw(0.25);
  assert.deepEqual(displayed, expected);
  assert.deepEqual(bake.data, initial);
});
