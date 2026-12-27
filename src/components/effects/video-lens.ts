import { linkPrograms } from "./webgl-programs";

/**
 * Video lens: redraws a video (or still image) frame through a point-mass
 * gravitational lens. Away from the lens the picture is untouched, so the
 * canvas can sit directly over the element it copies; near it the footage
 * bends into arcs around a dark centre, with a little colour fringing.
 *
 * Raw WebGL 1, no dependencies. Returns null when a context is unavailable.
 */

const VERTEX = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision highp float;

uniform sampler2D uFrame;
uniform vec2 uRes;
uniform float uDpr;
uniform vec4 uFit;    // left, top, width, height of the picture in css px
uniform vec2 uLens;   // css px, origin bottom left
uniform float uTheta;
uniform float uRing;
uniform float uIvory;

// The ivory hero's footage is baked: the dark footage through a colour filter,
// multiplied onto cream paper twice (see scripts/assets/bake-light-hero.mjs).
// The lens darkens and lights the dark footage, so for ivory this steps back
// to it, and forward again afterwards. FILTER and LIFT are that filter as one
// matrix and offset.
const vec3 PAPER = vec3(1.0, 0.972549, 0.92549);
const mat3 FILTER = mat3(-0.886621, -0.088494, -0.478606, -0.742431, -0.764003, 0.077505, 0.288483, -0.199172, -0.595069);
const mat3 UNFILTER = mat3(-0.845581, -0.076747, 0.670094, 0.754502, -1.197432, -0.762796, -0.662463, 0.363579, -1.100313);
const vec3 LIFT = vec3(1.380569, 1.091669, 1.036170);

vec3 toDark(vec3 ivory) {
  vec3 c = vec3(0.0952) - ivory / PAPER;
  vec3 tinted = (sqrt(max(vec3(0.0), 0.18455616 - 1.9008 * c)) - 0.4296) / 0.9504;
  return UNFILTER * (tinted - LIFT);
}
vec3 toIvory(vec3 dark) {
  vec3 tinted = clamp(FILTER * dark + LIFT, 0.0, 1.0);
  return PAPER * (0.34 + 0.66 * tinted) * (0.28 + 0.72 * tinted);
}

vec3 frameAt(vec2 s) {
  vec2 uv = (vec2(s.x, uRes.y - s.y) - uFit.xy) / uFit.zw;
  vec3 color = texture2D(uFrame, clamp(uv, 0.0, 1.0)).rgb;
  return uIvory > 0.5 ? toDark(color) : color;
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr;
  vec2 d = p - uLens;
  float r = max(length(d), 0.5);
  vec2 bend = d * (uTheta * uTheta / (r * r));
  vec3 col = vec3(
    frameAt(p - bend * 0.94).r,
    frameAt(p - bend).g,
    frameAt(p - bend * 1.07).b
  );
  col *= smoothstep(0.16 * uTheta, 0.7 * uTheta, r);
  float w = uTheta * 0.045 + 1.2;
  float dr = (r - uTheta) / w;
  col += vec3(1.0, 0.88, 0.68) * (exp(-dr * dr) * 0.42 + exp(-dr * dr / 25.0) * 0.08) * uRing;
  gl_FragColor = vec4(uIvory > 0.5 ? toIvory(col) : col, 1.0);
}
`;

export type VideoLensSource = HTMLVideoElement | HTMLImageElement;

function uploadFrame(gl: WebGLRenderingContext, source: VideoLensSource) {
  // Chrome can spend an entire interaction converting a decoded WebP to an
  // RGBA texture on the main thread. Let the canvas do the conversion at
  // native resolution, once per poster. Video already has a fast upload path.
  if (!("videoWidth" in source) && typeof OffscreenCanvas !== "undefined") {
    try {
      const surface = new OffscreenCanvas(source.naturalWidth, source.naturalHeight);
      const context = surface.getContext("2d", { alpha: false });
      if (context) {
        context.drawImage(source, 0, 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, surface);
        return;
      }
    } catch {
      // The browser may support 2D offscreen drawing but not the WebGL copy.
    }
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
}

export function sizeLensCanvas(canvas: HTMLCanvasElement, width: number, height: number, dpr: number) {
  const pixelsWide = Math.round(width * dpr);
  const pixelsHigh = Math.round(height * dpr);
  if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
  if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
}

export async function createVideoLens(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;

  const programs = await linkPrograms(gl, [{
    vertex: VERTEX,
    fragment: FRAGMENT,
    attributes: ["aPosition"],
    uniforms: ["uRes", "uDpr", "uFit", "uLens", "uTheta", "uRing", "uIvory", "uFrame"],
  }], signal);
  if (!programs) return null;
  const [{ program, uniforms }] = programs;
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  if (!buffer || !texture) {
    gl.deleteBuffer(buffer);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const { uRes, uDpr, uFit, uLens, uTheta, uRing, uIvory, uFrame } = uniforms;
  gl.uniform1i(uFrame, 0);

  let height = 1;
  let lost = false;
  let uploadedSource: VideoLensSource | null = null;
  let uploadedStamp: number | string = "";
  // What the canvas is showing now. The page can refresh several times per
  // video frame, and redrawing the same picture costs a full-screen pass.
  const shown = [0, 0, 0, 0, 0, 0, 0, 0];
  let stale = true;

  // Counts the frames the video actually presents. `currentTime` moves on
  // every animation frame during playback, so it cannot tell a new frame
  // from a repeat; it is only the fallback where the callback is missing.
  let watched: HTMLVideoElement | null = null;
  let watchHandle = 0;
  let presented = 0;
  let generation = 0;

  const unwatch = () => {
    if (!watched) return;
    watched.cancelVideoFrameCallback(watchHandle);
    generation++;
    watched = null;
    uploadedSource = null;
  };

  const videoStamp = (video: HTMLVideoElement): number => {
    if (typeof video.requestVideoFrameCallback !== "function") return video.currentTime;
    if (watched !== video) {
      unwatch();
      watched = video;
      // Nothing is known about frames presented while unwatched.
      uploadedSource = null;
      presented = 0;
      const token = generation;
      const onFrame: VideoFrameRequestCallback = (_now, metadata) => {
        if (generation !== token) return;
        presented = metadata.presentedFrames;
        watchHandle = video.requestVideoFrameCallback(onFrame);
      };
      watchHandle = video.requestVideoFrameCallback(onFrame);
    }
    return presented;
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    unwatch();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    // A paused video may never deliver another callback to cancel itself.
    sleep: unwatch,

    /** Whether the source is the ivory hero's baked footage. */
    setIvory(ivory: boolean) {
      stale = true;
      gl.uniform1f(uIvory, ivory ? 1 : 0);
    },

    resize(width: number, nextHeight: number, dpr: number) {
      height = nextHeight;
      stale = true;
      sizeLensCanvas(canvas, width, height, dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, width, height);
      gl.uniform1f(uDpr, dpr);
    },

    /**
     * Draws one frame. `fit` is where the picture lands inside the canvas
     * (CSS px, from the top left). Mirror only a fresh draw. On a cache hit
     * the browser may have already cleared the WebGL drawing buffer.
     */
    render(
      source: VideoLensSource,
      fit: { left: number; top: number; width: number; height: number },
      lensX: number,
      lensY: number,
      theta: number,
      ring: number,
    ) {
      if (lost) return false;
      // Uploading a frame is the expensive part, so only upload when the
      // picture changed: another source, a new video frame or a new image.
      if (source !== watched) unwatch();
      const stamp = "currentTime" in source ? videoStamp(source) : source.currentSrc;
      if (source !== uploadedSource || stamp !== uploadedStamp) {
        try {
          uploadFrame(gl, source);
        } catch {
          unwatch();
          uploadedSource = null;
          return false;
        }
        uploadedSource = source;
        uploadedStamp = stamp;
        stale = true;
      }
      const next = [fit.left, fit.top, fit.width, fit.height, lensX, lensY, theta, ring];
      // A fiftieth of a pixel is far below anything the eye or the screen can
      // show; it only tells a lens that has settled from one that is moving.
      if (!stale && next.every((value, index) => Math.abs(value - shown[index]) < 0.02)) return "cached";
      stale = false;
      next.forEach((value, index) => {
        shown[index] = value;
      });
      gl.uniform4f(uFit, fit.left, fit.top, fit.width, fit.height);
      gl.uniform2f(uLens, lensX, height - lensY);
      gl.uniform1f(uTheta, theta);
      gl.uniform1f(uRing, ring);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return "drawn";
    },

    dispose() {
      unwatch();
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
