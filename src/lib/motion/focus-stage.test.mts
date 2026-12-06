import assert from "node:assert/strict";
import test from "node:test";

const { focusStage } = (await import(new URL("./focus-stage.ts", import.meta.url).href)) as typeof import("./focus-stage");

/** Strength of the stacked copies: each one composites over the blurrier one below it. */
function strength({ soft, mid, sharp }: { soft: number; mid: number; sharp: number }) {
  const lower = mid + soft * (1 - mid);
  return sharp + lower * (1 - sharp);
}

test("an untouched word is the 7px blur at 10% and a read word is sharp text", () => {
  assert.deepEqual(focusStage(0), { soft: 0.1, mid: 0, sharp: 0 });
  assert.deepEqual(focusStage(1), { soft: 0, mid: 0, sharp: 1 });
});

test("the stacked copies keep the word at the strength the old fade had", () => {
  for (let index = 0; index <= 100; index += 1) {
    const t = index / 100;
    assert.ok(Math.abs(strength(focusStage(t)) - (0.1 + 0.9 * t)) < 1e-9, `t=${t}`);
  }
});

test("the blur hands from the soft copy to the mid copy to sharp text in order", () => {
  const atMid = focusStage(4 / 7); // blur 3px: all mid
  assert.equal(atMid.sharp, 0);
  assert.ok(Math.abs(atMid.soft) < 1e-9);
  assert.ok(focusStage(0.3).soft > 0 && focusStage(0.3).sharp === 0);
  assert.ok(focusStage(0.8).sharp > 0 && focusStage(0.8).soft === 0);
});

test("progress outside the read is clamped", () => {
  assert.deepEqual(focusStage(-2), focusStage(0));
  assert.deepEqual(focusStage(3), focusStage(1));
});
