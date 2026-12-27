/// <reference lib="webworker" />

import { FONT_PRELOADS } from "@/app/font-preloads.generated";
import { createContactScene, type ContactInit, type ContactInput } from "./contact-scene";

const scope = self as unknown as DedicatedWorkerGlobalScope;
let scene: ReturnType<typeof createContactScene> = null;

// FontFaceSet is local to each worker. Use the same hashed subsets already
// preloaded by RootDocument so the orbit and readouts retain their type.
async function prepare() {
  if (!scope.requestAnimationFrame || !scope.fonts || typeof OffscreenCanvas === "undefined") {
    return false;
  }
  const faces = [
    ["Space Mono", "space-mono-700-", "700"],
    ["Geist Mono", "geist-mono-", "100 900"],
  ] as const;
  await Promise.all(faces.map(async ([family, prefix, weight]) => {
    const url = FONT_PRELOADS.find(path => path.startsWith(`/fonts/${prefix}`));
    if (!url) throw new Error("Missing contact font");
    const face = new FontFace(family, `url("${url}")`, { weight });
    scope.fonts.add(await face.load());
  }));
  return true;
}

scope.onmessage = ({ data }: MessageEvent<ContactInit | ContactInput>) => {
  if (data.type === "init") {
    scene = createContactScene(data.canvas, data.finePointer, false, data.timeOrigin);
    data.canvas.addEventListener("contextlost", () => scope.postMessage("failed"));
    scope.postMessage(scene ? "started" : "failed");
  } else {
    scene?.input(data);
  }
};

prepare().then(
  ready => scope.postMessage(ready ? "ready" : "failed"),
  () => scope.postMessage("failed"),
);
