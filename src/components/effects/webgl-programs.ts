type ProgramSource = Readonly<{
  vertex: string;
  fragment: string;
  attributes: readonly string[];
  uniforms: readonly string[];
}>;

/** Submit the whole batch before asking the GPU for results. Checking each
 * shader as it compiles serializes the work and blocks the first scroll.
 * A failed shader also fails its program's link, so one check covers both. */
export async function linkPrograms(
  gl: WebGLRenderingContext,
  sources: readonly ProgramSource[],
  signal?: AbortSignal,
  frames: Pick<Window, "requestAnimationFrame" | "cancelAnimationFrame"> = globalThis,
) {
  if (signal?.aborted) return null;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const programs: WebGLProgram[] = [];
  const fail = () => {
    for (const program of programs) gl.deleteProgram(program);
    return null;
  };

  for (const source of sources) {
    const program = gl.createProgram();
    if (!program) return fail();
    programs.push(program);

    const attach = (type: number, code: string) => {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      // The attached shader lives until its program is deleted.
      gl.deleteShader(shader);
      return true;
    };
    if (!attach(gl.VERTEX_SHADER, source.vertex) || !attach(gl.FRAGMENT_SHADER, source.fragment)) {
      return fail();
    }
    source.attributes.forEach((name, index) => gl.bindAttribLocation(program, index, name));
    gl.linkProgram(program);
  }

  if (parallel) {
    // Neither effect has its own render loop running at startup. Flush the
    // batch now, then check availability at most once per animation frame.
    // LINK_STATUS and uniform lookups can block until the driver is done.
    gl.flush();
    await new Promise<void>((resolve) => {
      let frame: number;
      const cancel = () => {
        frames.cancelAnimationFrame(frame);
        resolve();
      };
      const poll = () => {
        if (
          gl.isContextLost() ||
          programs.every(program => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))
        ) {
          signal?.removeEventListener("abort", cancel);
          resolve();
        } else {
          frame = frames.requestAnimationFrame(poll);
        }
      };
      signal?.addEventListener("abort", cancel, { once: true });
      frame = frames.requestAnimationFrame(poll);
    });
    if (signal?.aborted || gl.isContextLost()) return fail();
  }

  for (const program of programs) {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fail();
  }
  return programs.map((program, index) => {
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    for (const name of sources[index].uniforms) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms };
  });
}
