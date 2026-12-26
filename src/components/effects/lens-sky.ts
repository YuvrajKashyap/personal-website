/**
 * Lens sky: the Home starfield as a fragment shader, with the cursor acting
 * as a gravitational lens.
 *
 * Every pixel asks where its light came from. For a point mass the answer is
 * exact: light seen at distance r from the lens left the sky at
 * r - theta^2 / r, where theta is the Einstein radius. Sampling the stars and
 * the chapter titles at that source position smears them into arcs around the
 * cursor, opens a dark patch at its centre, and (with three slightly
 * different bend strengths per colour channel) fringes the letters the way a
 * real lens splits light.
 *
 * Asking that of every pixel is what the lens needs up close, but almost all
 * of the sky is empty, and on a large, fast screen it kept an integrated GPU
 * pinned. So only a box around the lens runs the full shader. Everywhere else
 * each star, title and constellation is a small quad covering just its own
 * pixels, evaluated with the same formulas, so the two meet without a seam.
 *
 * Raw WebGL 1, no dependencies. `createLensSky` returns null when a context
 * is unavailable so the caller can fall back to the 2D starfield.
 */

/**
 * The same five samples decide a star's presence, position, brightness and
 * tint in both shaders. Compute their common terms once per cell. The old
 * shuffle added 34*n^2 modulo 289 at each of three steps. Since 34^2 is a
 * multiple of 289, earlier additions don't affect later squares, and those
 * squares only need the coordinates modulo 17. Advancing the seed by 20
 * advances the three inputs by (20,20,40), giving the quadratic below.
 * Keep integer intermediates exact so stars match at the lens boundary.
 */
const HASH = `
vec2 starSeries(vec2 id, float seed) {
  vec2 q = id - 17.0 * floor((id + 0.5) / 17.0);
  float x = q.x + seed;
  float y = x + q.y;
  vec3 n = vec3(x, y, y + seed);
  float base = id.x + id.y + 2.0 * seed + 34.0 * dot(n, n);
  float slope = 40.0 + 68.0 * dot(n, vec3(20.0, 20.0, 40.0));
  return vec2(base, slope);
}
float starSample(vec2 series, float i) {
  float n = series.x + i * series.y + 81600.0 * i * i;
  return (n - 289.0 * floor((n + 0.5) / 289.0)) / 289.0;
}
`;

const VERTEX = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision highp float;

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uScroll;
uniform vec2 uLens;
uniform float uTheta;
uniform float uRing;
uniform float uStretch;
uniform float uLight;
uniform vec3 uInk;
uniform vec3 uTitleInk;
uniform sampler2D uTitleA;
uniform sampler2D uTitleB;
uniform vec4 uRectA;
uniform vec4 uRectB;
uniform float uOnA;
uniform float uOnB;

${HASH}

// One depth of stars. Each cell of a jittered grid may hold one star; deeper
// layers use bigger cells and slide further as the page scrolls.
vec3 layer(vec2 p, float cell, float seed, float depth) {
  vec2 g = (p - vec2(0.0, uScroll * depth)) / cell;
  vec2 id = floor(g);
  vec2 f = fract(g);
  vec2 series = starSeries(id, seed);
  float h = starSample(series, 0.0);
  if (h < 0.56) return vec3(0.0);
  vec2 c = vec2(starSample(series, 1.0), starSample(series, 2.0)) * 0.5 + 0.25;
  vec2 d = (f - c) * cell;
  // Fast scrolls stretch stars along the direction of travel. The stretch
  // is capped by the cell size so a streak never outgrows its own cell.
  float st = min(uStretch, cell * 0.069);
  float dd = length(vec2(d.x, d.y / (1.0 + st)));
  float b = pow(starSample(series, 3.0), 5.0);
  float rad = 0.75 + b * 1.7;
  float tw = 0.8 + 0.2 * sin(uTime * (0.6 + h * 2.4) + h * 40.0);
  float s = smoothstep(rad, 0.0, dd) * (0.3 + b * 1.25) * tw / (1.0 + st * 0.1);
  // The soft halo stays round: stretching it is what drew tall glowing boxes.
  s += b * b * 0.3 * exp(-dot(d, d) / (rad * rad * 16.0));
  // Each cell only ever draws its own star, so fade to nothing before the
  // cell edge and no glow can be sliced off by it.
  vec2 e = abs(f - 0.5);
  s *= (1.0 - smoothstep(0.34, 0.5, e.x)) * (1.0 - smoothstep(0.34, 0.5, e.y));
  float kind = starSample(series, 4.0);
  vec3 tint = vec3(0.78, 0.84, 1.0);
  if (kind > 0.92) tint = vec3(1.0, 0.86, 0.68);
  else if (kind > 0.74) tint = vec3(0.86, 0.78, 1.0);
  return tint * s;
}

float titleAt(sampler2D tex, vec4 rect, vec2 s) {
  vec2 uv = (s - rect.xy) / rect.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return texture2D(tex, vec2(uv.x, 1.0 - uv.y)).a;
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr;
  vec2 src = p;
  vec2 bend = vec2(0.0);
  float shade = 1.0;
  float gain = 1.0;
  vec3 col = vec3(0.0);

  if (uTheta > 0.5) {
    vec2 d = p - uLens;
    float r = max(length(d), 0.5);
    bend = d * (uTheta * uTheta / (r * r));
    src = p - bend;
    shade = smoothstep(0.18 * uTheta, 0.75 * uTheta, r);
    float w = uTheta * 0.045 + 1.2;
    float dr = (r - uTheta) / w;
    // The Einstein ring: light piles up exactly at theta.
    col += vec3(0.74, 0.78, 1.0) * (exp(-dr * dr) * 0.6 + exp(-dr * dr / 25.0) * 0.12) * uRing;
    // Lensing magnifies: whatever sits near the ring gets brighter.
    gain = 1.0 + 1.4 * exp(-dr * dr / 60.0);
  }

  col += layer(src, 56.0, 1.0, 0.12) * shade;
  col += layer(src + 311.0, 102.0, 5.0, 0.2) * shade * 1.15;
  col += layer(src + 97.0, 172.0, 9.0, 0.34) * shade * 1.5;

  float fringe = mix(0.35, 1.0, shade) * gain;
  if (uOnA > 0.001) {
    vec3 ink = vec3(
      titleAt(uTitleA, uRectA, p - bend * 0.92),
      titleAt(uTitleA, uRectA, p - bend),
      titleAt(uTitleA, uRectA, p - bend * 1.09)
    );
    col += ink * uTitleInk * uOnA * fringe;
  }
  if (uOnB > 0.001) {
    vec3 ink = vec3(
      titleAt(uTitleB, uRectB, p - bend * 0.92),
      titleAt(uTitleB, uRectB, p - bend),
      titleAt(uTitleB, uRectB, p - bend * 1.09)
    );
    col += ink * uTitleInk * uOnB * fringe;
  }

  float peak = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  // Dark: light on black. Light: the same intensities laid down as ink.
  vec4 night = vec4(min(col, vec3(1.0)), peak);
  vec4 day = vec4(uInk * peak * 0.62, peak * 0.62);
  gl_FragColor = mix(night, day, uLight);
}
`;

/** How far the full shader reaches from the lens, in Einstein radii. Past
 * this the ring, the shade and the gain have all faded out. */
const NEAR = 2.5;

/** The three star depths, as in `main` above: cell, seed, depth, gain, offset. */
const STAR_LAYERS = [
  [56, 1, 0.12, 1, 0],
  [102, 5, 0.2, 1.15, 311],
  [172, 9, 0.34, 1.5, 97],
] as const;

// One quad per grid cell. The vertex shader finds the cell's star, collapses
// the quad when there is none, and otherwise sizes it to the star's own glow
// where the lens has moved it to.
const STAR_VERTEX = `
precision highp float;
attribute vec4 aCell; // column, row, corner x, corner y

uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec2 uLens;
uniform float uTheta;
uniform float uStretch;
uniform float uCell;
uniform float uSeed;
uniform float uDepth;
uniform float uGain;
uniform float uOffset;

varying vec4 vStar;   // centre of the star and of its cell, before lensing
varying vec4 vShape;  // radius, stretch, core and halo strength
varying vec3 vTint;

${HASH}

void main() {
  vec2 origin = vec2(uOffset, uOffset - uScroll * uDepth);
  vec2 id = floor(origin / uCell) + aCell.xy;
  vec2 series = starSeries(id, uSeed);
  float h = starSample(series, 0.0);
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  vStar = vec4(0.0);
  vShape = vec4(1.0, 0.0, 0.0, 0.0);
  vTint = vec3(0.0);
  if (h < 0.56) return;

  vec2 c = vec2(starSample(series, 1.0), starSample(series, 2.0)) * 0.5 + 0.25;
  vec2 star = (id + c) * uCell - origin;
  float st = min(uStretch, uCell * 0.069);
  float b = pow(starSample(series, 3.0), 5.0);
  float rad = 0.75 + b * 1.7;
  float tw = 0.8 + 0.2 * sin(uTime * (0.6 + h * 2.4) + h * 40.0);
  float kind = starSample(series, 4.0);
  vec3 tint = vec3(0.78, 0.84, 1.0);
  if (kind > 0.92) tint = vec3(1.0, 0.86, 0.68);
  else if (kind > 0.74) tint = vec3(0.86, 0.78, 1.0);

  vStar = vec4(star, (id + 0.5) * uCell - origin);
  vShape = vec4(rad, st, (0.3 + b * 1.25) * tw / (1.0 + st * 0.1), b * b * 0.3);
  vTint = tint * uGain;

  // The halo ends where it stops changing an 8 bit pixel.
  float halo = 4.0 * rad * sqrt(max(0.0, log(max(b * b * 0.3 * uGain * 800.0, 1.0))));
  vec2 reach = max(vec2(rad, rad * (1.0 + st)), vec2(halo));
  vec2 seen = star;
  if (uTheta > 0.5) {
    vec2 d = star - uLens;
    float r = max(length(d), 0.5);
    float image = (r + sqrt(r * r + 4.0 * uTheta * uTheta)) * 0.5;
    float grow = min(image / r, 1.5);
    seen = uLens + d * (image / r);
    reach = reach * grow + reach.yx * (grow - 1.0);
  }
  vec2 at = seen + aCell.zw * (reach + 1.0);
  gl_Position = vec4(at / uRes * 2.0 - 1.0, 0.0, 1.0);
}
`;

const STAR_FRAGMENT = `
precision highp float;
uniform float uDpr;
uniform vec2 uLens;
uniform float uTheta;
uniform float uCell;
uniform float uLight;
uniform vec3 uInk;
varying vec4 vStar;
varying vec4 vShape;
varying vec3 vTint;

void main() {
  vec2 src = gl_FragCoord.xy / uDpr;
  if (uTheta > 0.5) {
    vec2 d = src - uLens;
    float r = max(length(d), 0.5);
    src -= d * (uTheta * uTheta / (r * r));
  }
  vec2 d = src - vStar.xy;
  float dd = length(vec2(d.x, d.y / (1.0 + vShape.y)));
  float s = (1.0 - smoothstep(0.0, vShape.x, dd)) * vShape.z;
  s += vShape.w * exp(-dot(d, d) / (vShape.x * vShape.x * 16.0));
  vec2 e = abs(src - vStar.zw) / uCell;
  s *= (1.0 - smoothstep(0.34, 0.5, e.x)) * (1.0 - smoothstep(0.34, 0.5, e.y));
  vec3 col = vTint * s;
  float peak = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  gl_FragColor = mix(vec4(min(col, vec3(1.0)), peak), vec4(uInk * peak * 0.62, peak * 0.62), uLight);
}
`;

const TITLE_VERTEX = `
precision highp float;
attribute vec2 aPosition;
uniform vec2 uRes;
uniform float uTheta;
uniform vec4 uRect;
void main() {
  // Room for the farthest the lens can push a letter outside its near box.
  vec2 at = uRect.xy + uRect.zw * 0.5 + aPosition * (uRect.zw * 0.5 + uTheta * 0.45);
  gl_Position = vec4(at / uRes * 2.0 - 1.0, 0.0, 1.0);
}
`;

const TITLE_FRAGMENT = `
precision highp float;
uniform float uDpr;
uniform vec2 uLens;
uniform float uTheta;
uniform float uOn;
uniform float uLight;
uniform vec3 uInk;
uniform vec3 uTitleInk;
uniform vec4 uRect;
uniform sampler2D uTitle;

float titleAt(vec2 s) {
  vec2 uv = (s - uRect.xy) / uRect.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return texture2D(uTitle, vec2(uv.x, 1.0 - uv.y)).a;
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr;
  vec2 bend = vec2(0.0);
  if (uTheta > 0.5) {
    vec2 d = p - uLens;
    float r = max(length(d), 0.5);
    bend = d * (uTheta * uTheta / (r * r));
  }
  vec3 col = vec3(titleAt(p - bend * 0.92), titleAt(p - bend), titleAt(p - bend * 1.09));
  col *= uTitleInk * uOn;
  float peak = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  gl_FragColor = mix(vec4(min(col, vec3(1.0)), peak), vec4(uInk * peak * 0.62, peak * 0.62), uLight);
}
`;

// Constellations and meteors: capsules with a pixel of soft edge, the way a
// 2D canvas would stroke and fill them. A dot is a capsule of no length.
const LINE_VERTEX = `
precision highp float;
attribute vec4 aLine;  // from x, from y, to x, to y (CSS px from the top left)
attribute vec4 aShape; // corner x, corner y, half width, round caps
attribute vec4 aFrom;
attribute vec4 aTo;
uniform vec2 uRes;
varying vec2 vAt;
varying vec4 vShape;   // length, half width, round caps
varying vec4 vFrom;
varying vec4 vTo;
void main() {
  vec2 along = aLine.zw - aLine.xy;
  float size = length(along);
  vec2 dir = size > 0.0001 ? along / size : vec2(1.0, 0.0);
  float edge = aShape.z + 1.0;
  vAt = vec2(aShape.x > 0.0 ? size + edge : -edge, aShape.y * edge);
  vShape = vec4(size, aShape.zw, 0.0);
  vFrom = aFrom;
  vTo = aTo;
  vec2 at = aLine.xy + dir * vAt.x + vec2(-dir.y, dir.x) * vAt.y;
  gl_Position = vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

const LINE_FRAGMENT = `
precision highp float;
uniform float uDpr;
varying vec2 vAt;
varying vec4 vShape;
varying vec4 vFrom;
varying vec4 vTo;
void main() {
  float past = max(-vAt.x, vAt.x - vShape.x);
  float cover;
  if (vShape.z > 0.5) {
    float away = length(vec2(max(past, 0.0), vAt.y));
    cover = clamp((vShape.y - away) * uDpr + 0.5, 0.0, 1.0);
  } else {
    cover = clamp((vShape.y - abs(vAt.y)) * uDpr + 0.5, 0.0, 1.0) * clamp(0.5 - past * uDpr, 0.0, 1.0);
  }
  vec4 ink = mix(vFrom, vTo, vShape.x > 0.0 ? clamp(vAt.x / vShape.x, 0.0, 1.0) : 0.0);
  float alpha = ink.a * cover;
  gl_FragColor = vec4(ink.rgb * alpha, alpha);
}
`;

/** Room for every constellation, each joint's dot, and a meteor's two parts. */
const MAX_MARKS = 192;
/** Floats per corner of a mark: the line, its shape, and two colours. */
const MARK_FLOATS = 16;

/** An rgb colour as three 0..255 channels, and an alpha. */
export type MarkInk = readonly [number, number, number, number];

export type LensFrame = {
  time: number;
  scroll: number;
  /** CSS px from the top left of the canvas. */
  lensX: number;
  lensY: number;
  theta: number;
  ring: number;
  stretch: number;
};

export type LensTitleRect = { x: number; y: number; w: number; h: number; on: number };

const UNIFORMS = [
  "uRes",
  "uDpr",
  "uTime",
  "uScroll",
  "uLens",
  "uTheta",
  "uRing",
  "uStretch",
  "uLight",
  "uInk",
  "uTitleInk",
  "uTitleA",
  "uTitleB",
  "uRectA",
  "uRectB",
  "uOnA",
  "uOnB",
] as const;

type UniformName = (typeof UNIFORMS)[number];

type Uniforms = Record<string, WebGLUniformLocation | null>;

function link(
  gl: WebGLRenderingContext,
  vertexSource: string,
  fragmentSource: string,
  names: readonly string[],
  attributes: readonly string[] = ["aPosition"],
) {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  attributes.forEach((name, index) => gl.bindAttribLocation(program, index, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  // The program keeps them for as long as it needs them.
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const uniforms: Uniforms = {};
  for (const name of names) uniforms[name] = gl.getUniformLocation(program, name);
  return { program, uniforms };
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createLensSky(canvas: HTMLCanvasElement, titleCount: number) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;
  if (gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision === 0) {
    return null;
  }

  const near = link(gl, VERTEX, FRAGMENT, UNIFORMS);
  const stars = link(gl, STAR_VERTEX, STAR_FRAGMENT, [
    "uRes", "uDpr", "uTime", "uScroll", "uLens", "uTheta", "uStretch", "uLight", "uInk",
    "uCell", "uSeed", "uDepth", "uGain", "uOffset",
  ], ["aCell"]);
  const lettering = link(gl, TITLE_VERTEX, TITLE_FRAGMENT, [
    "uRes", "uDpr", "uLens", "uTheta", "uOn", "uLight", "uInk", "uTitleInk", "uRect", "uTitle",
  ]);
  const marks = link(gl, LINE_VERTEX, LINE_FRAGMENT, ["uRes", "uDpr"], [
    "aLine", "aShape", "aFrom", "aTo",
  ]);
  if (!near || !stars || !lettering || !marks) return null;
  const programs = [near, stars, lettering, marks];
  const uniform = near.uniforms as Record<UniformName, WebGLUniformLocation | null>;

  /** Slots are fixed at link time. Only the marks use more than one vec4. */
  gl.enableVertexAttribArray(0);
  let slots = 1;
  const attach = (buffer: WebGLBuffer | null, size: number, count = 1) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    while (slots < count) gl.enableVertexAttribArray(slots++);
    while (slots > count) gl.disableVertexAttribArray(--slots);
    const bytes = size * Float32Array.BYTES_PER_ELEMENT;
    for (let slot = 0; slot < count; slot++) {
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, count * bytes, slot * bytes);
    }
  };

  // Two triangles over the clip square (or, for a title, over its own box).
  const square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  /** One grid of cells per star depth, rebuilt when the canvas changes size. */
  const grids = STAR_LAYERS.map(() => ({ buffer: gl.createBuffer(), count: 0 }));
  const markBuffer = gl.createBuffer();
  const markData = new Float32Array(MAX_MARKS * 6 * MARK_FLOATS);
  let markCount = 0;

  const makeTexture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(4),
    );
    return texture;
  };
  const titles = Array.from({ length: titleCount }, makeTexture);
  const ready = new Array<boolean>(titleCount).fill(false);

  gl.disable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  gl.useProgram(near.program);
  gl.uniform1i(uniform.uTitleA, 0);
  gl.uniform1i(uniform.uTitleB, 1);

  let width = 1;
  let height = 1;
  let dpr = 1;
  let lost = false;
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    isLost() {
      return lost;
    },

    resize(nextWidth: number, nextHeight: number, nextDpr: number) {
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      for (const { program, uniforms } of programs) {
        gl.useProgram(program);
        gl.uniform2f(uniforms.uRes, canvas.width / dpr, canvas.height / dpr);
        gl.uniform1f(uniforms.uDpr, dpr);
      }
      STAR_LAYERS.forEach(([cell], layer) => {
        // One spare cell on every side: the lens can pull in a star from
        // just past the edge, and the grid slides within its first cell.
        const columns = Math.ceil(width / cell) + 3;
        const rows = Math.ceil(height / cell) + 3;
        const cells = new Float32Array(columns * rows * 24);
        let at = 0;
        for (let row = -1; row < rows - 1; row += 1) {
          for (let column = -1; column < columns - 1; column += 1) {
            for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) {
              cells[at] = column;
              cells[at + 1] = row;
              cells[at + 2] = x;
              cells[at + 3] = y;
              at += 4;
            }
          }
        }
        grids[layer].count = columns * rows * 6;
        gl.bindBuffer(gl.ARRAY_BUFFER, grids[layer].buffer);
        gl.bufferData(gl.ARRAY_BUFFER, cells, gl.STATIC_DRAW);
      });
    },

    /** Star and title colours as 0..1 rgb. `light` lays them down as ink. */
    setTheme(light: boolean, ink: readonly number[], titleInk: readonly number[]) {
      for (const { program, uniforms } of [near, stars, lettering]) {
        gl.useProgram(program);
        gl.uniform1f(uniforms.uLight, light ? 1 : 0);
        gl.uniform3f(uniforms.uInk, ink[0], ink[1], ink[2]);
        if (uniforms.uTitleInk) {
          gl.uniform3f(uniforms.uTitleInk, titleInk[0], titleInk[1], titleInk[2]);
        }
      }
    },

    /**
     * Queues a straight mark for the next frame, over the stars: a stroke
     * from one point to another (CSS px from the top left), or a dot when the
     * two are the same. The colour runs from `from` to `to` along it.
     */
    addMark(
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      halfWidth: number,
      round: boolean,
      from: MarkInk,
      to: MarkInk,
    ) {
      if (markCount >= MAX_MARKS) return;
      let at = markCount * 6 * MARK_FLOATS;
      markCount += 1;
      for (let corner = 0; corner < 6; corner += 1) {
        markData[at] = x0;
        markData[at + 1] = y0;
        markData[at + 2] = x1;
        markData[at + 3] = y1;
        markData[at + 4] = corner === 1 || corner === 4 || corner === 5 ? 1 : -1;
        markData[at + 5] = corner === 2 || corner === 3 || corner === 5 ? 1 : -1;
        markData[at + 6] = halfWidth;
        markData[at + 7] = round ? 1 : 0;
        for (let channel = 0; channel < 4; channel += 1) {
          const scale = channel < 3 ? 255 : 1;
          markData[at + 8 + channel] = from[channel] / scale;
          markData[at + 12 + channel] = to[channel] / scale;
        }
        at += MARK_FLOATS;
      }
    },

    /** A chapter title, drawn to a 2D canvas, becomes part of the sky. */
    setTitle(slot: number, source: HTMLCanvasElement | null) {
      ready[slot] = false;
      if (!source) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, titles[slot]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      ready[slot] = true;
    },

    hasTitle(slot: number) {
      return ready[slot];
    },

    /**
     * Draws one frame. Up to two titles can be on screen at once; pass their
     * slots and rects (CSS px from the top left), or -1 for none.
     */
    render(
      frame: LensFrame,
      slotA: number,
      rectA: LensTitleRect | null,
      slotB: number,
      rectB: LensTitleRect | null,
    ) {
      const queued = markCount;
      markCount = 0;
      if (lost) return;
      const { theta } = frame;
      const lensX = frame.lensX;
      const lensY = height - frame.lensY;
      const place = (rect: LensTitleRect, location: WebGLUniformLocation | null) =>
        gl.uniform4f(location, rect.x, height - (rect.y + rect.h), rect.w, rect.h);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      // 1. Every star, as a quad of its own.
      gl.useProgram(stars.program);
      gl.uniform1f(stars.uniforms.uTime, frame.time);
      gl.uniform1f(stars.uniforms.uScroll, frame.scroll);
      gl.uniform2f(stars.uniforms.uLens, lensX, lensY);
      gl.uniform1f(stars.uniforms.uTheta, theta);
      gl.uniform1f(stars.uniforms.uStretch, frame.stretch);
      STAR_LAYERS.forEach(([cell, seed, depth, gain, offset], layer) => {
        gl.uniform1f(stars.uniforms.uCell, cell);
        gl.uniform1f(stars.uniforms.uSeed, seed);
        gl.uniform1f(stars.uniforms.uDepth, depth);
        gl.uniform1f(stars.uniforms.uGain, gain);
        gl.uniform1f(stars.uniforms.uOffset, offset);
        attach(grids[layer].buffer, 4);
        gl.drawArrays(gl.TRIANGLES, 0, grids[layer].count);
      });

      // 2. The chapter titles, each over its own box.
      const titled = [
        [slotA, rectA],
        [slotB, rectB],
      ] as const;
      attach(square, 2);
      if (rectA || rectB) {
        gl.useProgram(lettering.program);
        gl.uniform2f(lettering.uniforms.uLens, lensX, lensY);
        gl.uniform1f(lettering.uniforms.uTheta, theta);
        gl.activeTexture(gl.TEXTURE0);
        for (const [slot, rect] of titled) {
          if (!rect || slot < 0 || !ready[slot]) continue;
          gl.bindTexture(gl.TEXTURE_2D, titles[slot]);
          place(rect, lettering.uniforms.uRect);
          gl.uniform1f(lettering.uniforms.uOn, rect.on);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }

      // 3. The lens itself: replace a box around it with the full shader.
      gl.disable(gl.BLEND);
      if (theta > 0.5) {
        const reach = theta * NEAR;
        const left = Math.max(0, Math.floor((lensX - reach) * dpr));
        const bottom = Math.max(0, Math.floor((lensY - reach) * dpr));
        const right = Math.min(canvas.width, Math.ceil((lensX + reach) * dpr));
        const top = Math.min(canvas.height, Math.ceil((lensY + reach) * dpr));
        if (right > left && top > bottom) {
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(left, bottom, right - left, top - bottom);
          gl.useProgram(near.program);
          gl.uniform1f(uniform.uTime, frame.time);
          gl.uniform1f(uniform.uScroll, frame.scroll);
          gl.uniform2f(uniform.uLens, lensX, lensY);
          gl.uniform1f(uniform.uTheta, theta);
          gl.uniform1f(uniform.uRing, frame.ring);
          gl.uniform1f(uniform.uStretch, frame.stretch);
          titled.forEach(([slot, rect], unit) => {
            const live = rect !== null && slot >= 0 && ready[slot];
            gl.activeTexture(unit === 0 ? gl.TEXTURE0 : gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, titles[live ? slot : 0]);
            if (live && rect) place(rect, unit === 0 ? uniform.uRectA : uniform.uRectB);
            gl.uniform1f(unit === 0 ? uniform.uOnA : uniform.uOnB, live && rect ? rect.on : 0);
          });
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          gl.disable(gl.SCISSOR_TEST);
        }
      }

      // 4. Constellations and meteors, laid over the finished sky.
      if (queued > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(marks.program);
        attach(markBuffer, 4, 4);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          markData.subarray(0, queued * 6 * MARK_FLOATS),
          gl.DYNAMIC_DRAW,
        );
        gl.drawArrays(gl.TRIANGLES, 0, queued * 6);
      }
    },

    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      for (const texture of titles) gl.deleteTexture(texture);
      gl.deleteBuffer(square);
      gl.deleteBuffer(markBuffer);
      for (const grid of grids) gl.deleteBuffer(grid.buffer);
      for (const { program } of programs) gl.deleteProgram(program);
    },
  };
}

export type LensSky = NonNullable<ReturnType<typeof createLensSky>>;
