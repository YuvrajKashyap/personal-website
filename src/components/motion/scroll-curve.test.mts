import assert from "node:assert/strict";
import test from "node:test";

const url = new URL("./scroll-curve.ts", import.meta.url).href;
const { buildScrollCurve } = (await import(url)) as typeof import("./scroll-curve");

test("the dark desktop path keeps the same SVG control points, anchors and endpoints", () => {
  const points = [
    { x: 60, y: 6 },
    { x: 26, y: 298 },
    { x: 134, y: 1165.3 },
    { x: 26, y: 3587.27 },
    { x: 134, y: 7217.04 },
    { x: 70, y: 8260 },
  ];
  const curve = buildScrollCurve(points);
  assert.equal(curve.d, "M 60.0 6.0 C 54.3 54.7, 13.7 104.8, 26.0 298.0 C 38.3 491.2, 134.0 617.1, 134.0 1165.3 C 134.0 1713.5, 26.0 2578.6, 26.0 3587.3 C 26.0 4595.9, 126.7 6438.3, 134.0 7217.0 C 141.3 7995.8, 80.7 8086.2, 70.0 8260.0");
  for (const point of points) assert.equal(curve.xAtY(Number(point.y.toFixed(1))), point.x);
  assert.equal(curve.xAtY(-1), 60);
  assert.equal(curve.xAtY(9000), 70);
  assert.equal(curve.fracAtY(-1), 0);
  assert.equal(curve.fracAtY(9000), 1);
  for (let y = 7; y <= 8260; y++) {
    assert.ok(curve.fracAtY(y) > curve.fracAtY(y - 1));
    assert.ok(curve.minX <= curve.xAtY(y) && curve.xAtY(y) <= curve.maxX);
  }
});

test("the traveler follows each cubic to a fraction of a CSS pixel", () => {
  const curve = buildScrollCurve([{ x: 0, y: 0 }, { x: 120, y: 360 }, { x: 0, y: 720 }]);
  for (let i = 0; i <= 1000; i++) {
    const t = i / 1000;
    const s = 1 - t;
    const x = 3 * s * s * t * 20 + 3 * s * t * t * 120 + t ** 3 * 120;
    const y = 3 * s * s * t * 60 + 3 * s * t * t * 240 + t ** 3 * 360;
    assert.ok(Math.abs(curve.xAtY(y) - x) < 0.01);
    assert.ok(Math.abs(curve.xAtY(720 - y) - x) < 0.01);
  }
  assert.ok(Math.abs(curve.fracAtY(360) - 0.5) < 1e-10);
});
