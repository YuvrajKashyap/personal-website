import assert from "node:assert/strict";
import test from "node:test";

import type { WorldBake } from "./celestial-scene";
import type { PixelWorkerRequest } from "./pixel-worker-protocol";

const url = new URL("./pixel-worker-client.ts", import.meta.url).href;

test("world registration transfers private buffers and preserves the page's cached arrays", async (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "Worker");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "Worker", original);
    else Reflect.deleteProperty(globalThis, "Worker");
  });
  const messages: PixelWorkerRequest[] = [];
  const sizes: number[] = [];
  let reject = false;
  class TestWorker {
    postMessage(message: PixelWorkerRequest, transfer: ArrayBuffer[]) {
      if (reject) throw new Error("worker unavailable");
      sizes.push(transfer.length);
      messages.push(structuredClone(message, { transfer }));
    }
    terminate() {}
  }
  Object.defineProperty(globalThis, "Worker", { configurable: true, value: TestWorker });
  const { pixelWorker } = (await import(url)) as typeof import("./pixel-worker-client");
  const bake: WorldBake = {
    map: new Uint8ClampedArray([12, 23, 34]),
    data: new Uint8ClampedArray([0, 0, 0, 255]),
    pixel: new Uint32Array([0]),
    row: new Uint32Array([4]),
    longitude: new Float32Array([-0.125]),
    light: new Float32Array([0.25]),
    rim: new Float32Array([0.5]),
  };
  const expected = structuredClone(bake);
  for (const theme of ["dark", "light"] as const) {
    const handle = pixelWorker.addWorld("moon", theme, bake);
    assert.ok(handle);
    assert.equal(sizes.at(-1), Object.keys(bake).length);
    assert.deepEqual(bake, expected);
    assert.deepEqual(messages.at(-1), { type: "world-add", world: handle, kind: "moon", theme, bake: expected });
    pixelWorker.removeWorld(handle);
    assert.deepEqual(messages.at(-1), { type: "world-remove", world: handle });
  }
  reject = true;
  assert.equal(pixelWorker.addWorld("moon", "light", bake), 0);
  assert.equal(pixelWorker.alive(), false);
  assert.deepEqual(bake, expected);
});
