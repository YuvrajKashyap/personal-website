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
const { createStarSurfacePainter, STAR_SIZE } = await import(new URL("./star-surface.ts", import.meta.url).href) as typeof import("./star-surface");
const scene = await import(new URL("./celestial-scene.ts", import.meta.url).href) as typeof import("./celestial-scene");
const { runBake, bakeTransfers } = await import(new URL("./bake-jobs.ts", import.meta.url).href) as typeof import("./bake-jobs");
const { peekBake, requestBake, takeBake } = await import(new URL("./bake-client.ts", import.meta.url).href) as typeof import("./bake-client");
hooks.deregister();

const geometry = ["pixel", "row", "longitude", "rim"] as const;

test("the two cached palettes share only the sphere geometry for all five Home worlds", () => {
  let sharedBytes = 0;
  for (const [kind, size, radius] of [
    ["giant", 380, 0.4737], ["moon", 220, 0.47], ["ice", 260, 0.47],
    ["ember", 220, 0.47], ["jade", 320, 0.47],
  ] as const) {
    const dark = { type: "world", kind, theme: "dark", size, radius } as const;
    const light = { ...dark, theme: "light" } as const;
    const first = takeBake(dark);
    const second = takeBake(light);
    assert.deepEqual(second, runBake(light));
    assert.equal(peekBake(dark), first);
    assert.equal(takeBake(light), second);
    for (const field of geometry) {
      assert.ok(first[field] === second[field], `${kind} should share ${field}`);
      sharedBytes += first[field].byteLength;
    }
    for (const field of ["map", "data", "light"] as const) {
      assert.ok(first[field].buffer !== second[field].buffer);
    }
  }
  assert.equal(sharedBytes, 4_690_560);
});

test("a change of world, size or radius keeps the geometry separate", () => {
  const job = { type: "world", kind: "moon", theme: "light", size: 32, radius: 0.47 } as const;
  const first = takeBake(job);
  for (const change of [{ kind: "ember" }, { size: 33 }, { radius: 0.45 }] as const) {
    const second = takeBake({ ...job, ...change, theme: "dark" });
    for (const field of geometry) assert.ok(first[field] !== second[field]);
  }
});

test("without a worker a pending bake reuses the other palette and respects a synchronous take", async (t) => {
  // Node has no browser Worker. Supply the timer used by the main-thread fallback.
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { setTimeout } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  });
  const job = { type: "world", kind: "ice", theme: "dark", size: 48, radius: 0.47 } as const;
  const pending = requestBake(job);
  const light = takeBake({ ...job, theme: "light" });
  const dark = await pending;
  assert.deepEqual(dark, runBake(job));
  for (const field of geometry) assert.ok(light[field] === dark[field]);
  assert.equal(peekBake(job), dark);

  const next = { ...job, size: 49 };
  const waiting = requestBake(next);
  const taken = takeBake(next);
  assert.equal(await waiting, taken);
});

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

test("the star keeps its disc, rippling edge and flares across turns and palettes", () => {
  const painter = createStarSurfacePainter();
  const data = new Uint8ClampedArray(STAR_SIZE * STAR_SIZE * 4).fill(37);
  function pixel(x: number, y: number) {
    const offset = (y * STAR_SIZE + x) * 4;
    return Array.from(data.subarray(offset, offset + 4));
  }

  // Samples from the original full projection, including a flare beyond the disc.
  painter.paint(data, 0, [255, 244, 214], [255, 184, 92], [214, 84, 30]);
  assert.deepEqual(pixel(92, 92), [168, 111, 54, 255]);
  assert.deepEqual(pixel(143, 99), [243, 217, 174, 255]);
  assert.deepEqual(pixel(40, 131), [252, 176, 87, 156]);
  assert.deepEqual(pixel(90, 181), [214, 84, 30, 0]);

  painter.paint(data, 13.66, [255, 226, 190], [226, 104, 60], [150, 30, 30]);
  assert.deepEqual(pixel(92, 92), [248, 197, 159, 255]);
  assert.deepEqual(pixel(143, 99), [217, 99, 58, 192]);
  assert.deepEqual(pixel(40, 131), [171, 51, 38, 48]);
  assert.deepEqual(pixel(90, 181), [150, 30, 30, 0]);
  assert.deepEqual(pixel(0, 0), [37, 37, 37, 37]);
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
