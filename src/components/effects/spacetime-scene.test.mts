import assert from "node:assert/strict";
import * as modules from "node:module";
import test from "node:test";

const resolve: modules.ResolveHook = (name, context, next) => {
  if (name.startsWith("@/components/effects/")) {
    return next(new URL(`./${name.split("/").at(-1)}.ts`, import.meta.url).href, context);
  }
  return next(name, context);
};
assert("registerHooks" in modules && typeof modules.registerHooks === "function");
const hooks = modules.registerHooks({ resolve });
const { createSpacetimeScene } = await import(
  new URL("./spacetime-scene.ts", import.meta.url).href
) as typeof import("./spacetime-scene");
hooks.deregister();

test("the phone well strokes the original eight paths directly, including landscape", t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "Path2D");
  Object.defineProperty(globalThis, "Path2D", {
    configurable: true, value: class { moveTo() {} lineTo() {} },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "Path2D", original);
    else Reflect.deleteProperty(globalThis, "Path2D");
  });
  const scene = createSpacetimeScene("well");
  // Line counts per shade captured from the original phone grid at rest.
  for (const [width, height, expected] of [
    [390, 420, [683, 490, 426, 372, 427, 425, 440, 588]],
    [844, 480, [644, 448, 427, 450, 464, 333, 213, 281]],
  ] as const) {
    const strokes: number[] = [];
    let lines = 0;
    const gradient = () => ({ addColorStop() {} });
    const context = new Proxy({
      canvas: { width: width * 1.5, height: height * 1.5 },
      createLinearGradient: gradient, createRadialGradient: gradient,
      beginPath() { lines = 0; },
      lineTo() { lines++; },
      stroke(path?: Path2D) { strokes.push(path ? -1 : lines); },
    }, {
      get: (target, key) => Reflect.get(target, key) ?? (() => {}),
    }) as unknown as CanvasRenderingContext2D;
    scene.resize(width, height, 1.5);
    scene.render(context, 0, true, true);
    assert.deepEqual(strokes.slice(0, 8), expected);
    strokes.length = 0;
    scene.render(context, 0, true, false);
    assert.equal(strokes[0], -1, "switching back to desktop restores the batched paths");
  }
});
