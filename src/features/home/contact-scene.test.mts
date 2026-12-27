import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";

const { createContactScene } = await import(
  new URL("./contact-scene.ts", import.meta.url).href
) as typeof import("./contact-scene");

// Test the same input stream the worker receives, without requiring a GPU.
function setup(t: TestContext, reduced = false, phoneVisuals = false) {
  let now = 0;
  let next = 0;
  const frames = new Map<number, FrameRequestCallback>();
  const paints: string[] = [];
  const messages: string[] = [];
  const draw = (name: string) => () => paints.push(name);
  const pen = {
    clearRect: draw("clear"), stroke: draw("stroke"), fill: draw("fill"), rotate: draw("rotate"),
    fillText(text: string) { messages.push(text); },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
  };
  const context = new Proxy(pen, {
    get(target, name) {
      return Reflect.get(target, name) ?? (() => {});
    },
  }) as unknown as CanvasRenderingContext2D;

  const globals = {
    requestAnimationFrame(fn: FrameRequestCallback) {
      frames.set(++next, fn);
      return next;
    },
    cancelAnimationFrame(id: number) { frames.delete(id); },
    Path2D: class {
      arc() {}
      moveTo() {}
      lineTo() {}
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  t.mock.method(performance, "now", () => now);
  const canvas = { width: 0, height: 0, getContext: () => context };
  const scene = createContactScene(canvas, true, reduced, performance.timeOrigin - 300, phoneVisuals);
  assert.ok(scene);
  scene.input({ type: "resize", width: 448, height: 448, dpr: 1 });
  const step = (ms: number) => {
    now += ms;
    paints.length = messages.length = 0;
    assert.equal(frames.size, 1);
    for (const [id, fn] of [...frames]) {
      frames.delete(id);
      fn(now);
    }
  };
  return { scene, frames, paints, messages, step };
}

const visible = { type: "visibility", inView: true, hidden: false } as const;

test("the phone globe keeps the original letter rotations and single canvas with a fine pointer", t => {
  const { scene, paints, messages, step } = setup(t, false, true);
  scene.input(visible);
  step(16);
  step(2100);
  assert.ok(paints.includes("rotate"));
  // The optional desktop mesh surface is unavailable in this environment.
  scene.input({ type: "resize", width: 320, height: 320, dpr: 2 });
  step(16);
  assert.ok(messages.includes("JARVIS?"));
  assert.ok(paints.includes("rotate"));
  scene.stop();
});

test("contact skips transparent boot phases and replays only on reentry", t => {
  const { scene, frames, paints, messages, step } = setup(t);
  assert.equal(frames.size, 0);
  scene.input(visible);
  scene.input(visible);
  step(16);
  assert.deepEqual(paints, ["clear"]);
  step(155);
  assert.ok(paints.includes("stroke"));
  assert.ok(!paints.includes("fill"));
  step(300);
  assert.ok(paints.includes("fill"));
  assert.equal(messages.length, 0);
  scene.input({ type: "copy" });
  step(250);
  assert.ok(messages.includes("ADDRESS COPIED"));
  scene.input({ ...visible, hidden: true });
  assert.equal(frames.size, 0);
  scene.input(visible);
  step(2100);
  assert.ok(messages.includes("JARVIS?"));
  scene.input({ ...visible, inView: false });
  assert.equal(frames.size, 0);
  scene.input(visible);
  step(16);
  assert.deepEqual(paints, ["clear"]);
  scene.stop();
  assert.equal(frames.size, 0);
});

test("reduced motion paints a complete still and never schedules a frame", t => {
  const { scene, frames, messages, paints } = setup(t, true);
  assert.ok(messages.includes("JARVIS?"));
  scene.input(visible);
  scene.input({ type: "resize", width: 448, height: 448, dpr: 1 });
  assert.equal(paints.filter(p => p === "clear").length, 1);
  scene.input({ type: "theme", light: true, font: "monospace" });
  assert.equal(paints.filter(p => p === "clear").length, 2);
  assert.equal(frames.size, 0);
});
