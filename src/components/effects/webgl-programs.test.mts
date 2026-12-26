import assert from "node:assert/strict";
import test from "node:test";

const url = new URL("./webgl-programs.ts", import.meta.url).href;
const { linkPrograms } = (await import(url)) as typeof import("./webgl-programs");

const sources = [
  { vertex: "v1", fragment: "f1", attributes: ["aCell"], uniforms: ["uDpr"] },
  { vertex: "v2", fragment: "f2", attributes: ["aLine", "aShape"], uniforms: ["uRes"] },
];

function setup(failure?: "shader" | "program" | "link", parallel = false) {
  const events: string[] = [];
  let programs = 0;
  let shaders = 0;
  const gl = {
    getExtension: () => parallel ? { COMPLETION_STATUS_KHR: 123 } : null,
    isContextLost: () => events.includes("lost"),
    flush: () => events.push("flush"),
    createProgram: () => (++programs === 2 && failure === "program" ? null : programs),
    createShader: () => (++shaders === 4 && failure === "shader" ? null : shaders),
    shaderSource() {},
    compileShader() {},
    attachShader() {},
    bindAttribLocation: (p: number, slot: number, name: string) =>
      events.push(`bind ${p} ${slot} ${name}`),
    linkProgram: (p: number) => events.push(`link ${p}`),
    deleteShader: (id: number) => events.push(`release ${id}`),
    deleteProgram: (p: number) => events.push(`delete ${p}`),
    getProgramParameter(p: number, key: number) {
      if (key === 123) {
        events.push(`poll ${p}`);
        return p === 1 || events.includes("ready");
      }
      events.push(`check ${p}`);
      return !(p === 2 && failure === "link");
    },
    getUniformLocation: (_: number, name: string) => name,
  } as unknown as WebGLRenderingContext;
  return { gl, events };
}

test("all lens programs start linking before the first blocking status check", async () => {
  const { gl, events } = setup();
  const programs = await linkPrograms(gl, sources);
  assert.deepEqual(events.filter((event) => !event.startsWith("release")), [
    "bind 1 0 aCell", "link 1", "bind 2 0 aLine", "bind 2 1 aShape", "link 2",
    "check 1", "check 2",
  ]);
  assert.equal(programs?.[0].uniforms.uDpr, "uDpr");
  assert.equal(programs?.[1].uniforms.uRes, "uRes");
});

test("allocation and link failures release the whole batch and select the fallback", async () => {
  for (const failure of ["shader", "program", "link"] as const) {
    const { gl, events } = setup(failure);
    const programs = await linkPrograms(gl, sources);
    assert.equal(programs, null);
    assert.deepEqual(events.filter((event) => event.startsWith("delete")),
      failure === "program" ? ["delete 1"] : ["delete 1", "delete 2"]);
    assert.equal(events.filter((event) => event.startsWith("release")).length,
      failure === "program" ? 2 : failure === "shader" ? 3 : 4);
  }
});

function nextFrame() {
  const queue = new Map<number, FrameRequestCallback>();
  let id = 0;
  return {
    requestAnimationFrame(callback: FrameRequestCallback) {
      queue.set(++id, callback);
      return id;
    },
    cancelAnimationFrame(handle: number) {
      queue.delete(handle);
    },
    tick() {
      const batch = Array.from(queue.values());
      queue.clear();
      for (const callback of batch) callback(0);
    },
    queue,
  };
}

test("parallel linking waits for the entire batch before reading link status", async () => {
  const { gl, events } = setup(undefined, true);
  const frames = nextFrame();
  const pending = linkPrograms(gl, sources, undefined, frames);
  frames.tick();
  assert.ok(events.includes("flush"));
  assert.ok(!events.includes("check 1"));
  assert.equal(frames.queue.size, 1);
  events.push("ready");
  frames.tick();
  const programs = await pending;
  assert.equal(programs?.[1].uniforms.uRes, "uRes");
  assert.ok(events.indexOf("check 1") > events.indexOf("poll 2"));
  assert.equal(frames.queue.size, 0);
});

test("unmount cancels pending shader work without waiting on the GPU", async () => {
  const { gl, events } = setup(undefined, true);
  const frames = nextFrame();
  const control = new AbortController();
  const pending = linkPrograms(gl, sources, control.signal, frames);
  control.abort();
  assert.equal(await pending, null);
  assert.equal(frames.queue.size, 0);
  assert.ok(!events.includes("check 1"));
  assert.deepEqual(events.filter(e => e.startsWith("delete")), ["delete 1", "delete 2"]);
});

test("an asynchronous link failure releases all programs and keeps the fallback", async () => {
  const { gl, events } = setup("link", true);
  const frames = nextFrame();
  const pending = linkPrograms(gl, sources, undefined, frames);
  events.push("ready");
  frames.tick();
  assert.equal(await pending, null);
  assert.equal(frames.queue.size, 0);
  assert.deepEqual(events.filter(e => e.startsWith("delete")), ["delete 1", "delete 2"]);
});

test("context loss while linking stops polling even before the renderer mounts", async () => {
  const { gl, events } = setup(undefined, true);
  const frames = nextFrame();
  const pending = linkPrograms(gl, sources, undefined, frames);
  frames.tick();
  events.push("lost");
  frames.tick();
  assert.equal(frames.queue.size, 0);
  assert.equal(await pending, null);
  assert.ok(!events.includes("check 1"));
  assert.deepEqual(events.filter(e => e.startsWith("delete")), ["delete 1", "delete 2"]);
});
