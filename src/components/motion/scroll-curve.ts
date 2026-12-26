export type PathPoint = Readonly<{ x: number; y: number }>;

const STEPS = 256;

/** Build the Catmull-Rom path and its position lookup from the same rounded
 * cubic controls. Chapter order makes y monotonic. Each new layout takes one
 * pass over the curves, with no SVG measurements per keyframe or scroll. */
export function buildScrollCurve(points: readonly PathPoint[]) {
  const size = (points.length - 1) * STEPS + 1;
  const xs = new Float64Array(size);
  const ys = new Float64Array(size);
  const lengths = new Float64Array(size);
  const first = points[0];
  let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  xs[0] = Number(first.x.toFixed(1));
  ys[0] = Number(first.y.toFixed(1));
  let minX = xs[0];
  let maxX = xs[0];
  let index = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    const controls = [
      p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6,
      p2.x, p2.y,
    ].map(value => value.toFixed(1));
    d += ` C ${controls[0]} ${controls[1]}, ${controls[2]} ${controls[3]}, ${controls[4]} ${controls[5]}`;
    const [x1, y1, x2, y2, x3, y3] = controls.map(Number);
    const x0 = xs[index];
    const y0 = ys[index];
    for (let step = 1; step <= STEPS; step++) {
      const t = step / STEPS;
      const s = 1 - t;
      const a = s * s * s;
      const b = 3 * s * s * t;
      const c = 3 * s * t * t;
      const e = t * t * t;
      const x = a * x0 + b * x1 + c * x2 + e * x3;
      const y = a * y0 + b * y1 + c * y2 + e * y3;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      lengths[index + 1] = lengths[index] + Math.hypot(x - xs[index], y - ys[index]);
      index++;
      xs[index] = x;
      ys[index] = y;
    }
  }

  function atY(values: Float64Array, y: number) {
    let low = 0;
    let high = size - 1;
    if (y <= ys[low]) return values[low];
    if (y >= ys[high]) return values[high];
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (ys[mid] < y) low = mid;
      else high = mid;
    }
    const t = (y - ys[low]) / (ys[high] - ys[low]);
    return values[low] + t * (values[high] - values[low]);
  }

  const total = lengths[size - 1];
  return {
    d, minX, maxX,
    xAtY: (y: number) => atY(xs, y),
    fracAtY: (y: number) => atY(lengths, y) / total,
  };
}
