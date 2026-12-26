import assert from "node:assert/strict";
import test from "node:test";

const url = new URL("./webgl-programs.ts", import.meta.url).href;
const { linkPrograms } = (await import(url)) as typeof import("./webgl-programs");

const sources = [
  { vertex: "v1", fragment: "f1", attributes: ["aCell"], uniforms: ["uDpr"] },
  { vertex: "v2", fragment: "f2", attributes: ["aLine", "aShape"], uniforms: ["uRes"] },
];

function setup(failure?: "shader" | "program" | "link") {
  const events: string[] = [];
  let programs = 0;
  let shaders = 0;
  const gl = {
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
    getProgramParameter(p: number) {
      events.push(`check ${p}`);
      return !(p === 2 && failure === "link");
    },
    getUniformLocation: (_: number, name: string) => name,
  } as unknown as WebGLRenderingContext;
  return { programs: linkPrograms(gl, sources), events };
}

test("all lens programs start linking before the first blocking status check", () => {
  const { programs, events } = setup();
  assert.deepEqual(events.filter((event) => !event.startsWith("release")), [
    "bind 1 0 aCell", "link 1", "bind 2 0 aLine", "bind 2 1 aShape", "link 2",
    "check 1", "check 2",
  ]);
  assert.equal(programs?.[0].uniforms.uDpr, "uDpr");
  assert.equal(programs?.[1].uniforms.uRes, "uRes");
});

test("allocation and link failures release the whole batch and select the fallback", () => {
  for (const failure of ["shader", "program", "link"] as const) {
    const { programs, events } = setup(failure);
    assert.equal(programs, null);
    assert.deepEqual(events.filter((event) => event.startsWith("delete")),
      failure === "program" ? ["delete 1"] : ["delete 1", "delete 2"]);
    assert.equal(events.filter((event) => event.startsWith("release")).length,
      failure === "program" ? 2 : failure === "shader" ? 3 : 4);
  }
});
