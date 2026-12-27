import { cancelFrame, frame, springValue } from "motion/react";

const TILT_SPRING = { stiffness: 240, damping: 20, mass: 0.55 };
type Point = { x: number; y: number };

/** The resting cover and keyboard preview work in CSS. Only a card that
 * actually gets hovered needs springs, and it keeps them for reversals. */
export function createPreviewMotion(card: HTMLElement) {
  const inner = card.querySelector<HTMLElement>(".project-tile-inner");
  const preview = card.querySelector<HTMLElement>(".project-tile-preview");
  const image = preview?.querySelector("img");
  const glare = card.querySelector<HTMLElement>(".project-tile-glare");
  if (!inner || !preview || !image || !glare) return;
  const fullFrame = card.dataset.previewFit === "contain";

  const hover = springValue<number>(0, { stiffness: 150, damping: 25 });
  const shiftX = springValue<number>(0, TILT_SPRING);
  const shiftY = springValue<number>(0, TILT_SPRING);
  const rotateX = springValue<number>(0, TILT_SPRING);
  const rotateY = springValue<number>(0, TILT_SPRING);
  const springs = [hover, shiftX, shiftY, rotateX, rotateY];
  let origin = "50% 50%";
  let entry: Point | undefined;
  let pointer: Point | undefined;
  let glarePosition: string | undefined;

  const paint = () => {
    const amount = Math.max(0, Math.min(1, hover.get()));
    // 175% clears the far corner even when entering at the opposite edge.
    preview.style.clipPath = `circle(${175 * amount}% at ${origin})`;
    if (!fullFrame) {
      image.style.transform = `perspective(900px) translateX(${shiftX.get()}px) translateY(${shiftY.get()}px) scale(${1.18 - 0.12 * amount}) rotateX(${rotateX.get()}deg) rotateY(${rotateY.get()}deg)`;
    }
    if (glarePosition !== undefined) {
      glare.style.transform = glarePosition;
      glarePosition = undefined;
    }
  };
  const schedule = () => frame.render(paint);
  for (const spring of springs) spring.on("change", schedule);

  const tilt = (x: number, y: number) => {
    glarePosition = x === 0.5 && y === 0.5
      ? ""
      : `translate3d(${x * 100 - 50}%, ${y * 100 - 50}%, 0)`;
    if (fullFrame) {
      schedule();
      return;
    }
    const horizontal = Math.max(-1, Math.min(1, 2 * x - 1));
    const vertical = Math.max(-1, Math.min(1, 2 * y - 1));
    shiftX.set(-9 * horizontal);
    shiftY.set(-9 * vertical);
    rotateX.set(-6 * vertical);
    rotateY.set(7 * horizontal);
    schedule();
  };

  // Keep the original entry in document coordinates if the viewport scrolls
  // before the read. The tilt follows the latest pointer in the viewport.
  const readPointer = () => {
    const start = entry;
    const latest = pointer;
    entry = pointer = undefined;
    if (!card.isConnected) return;
    if (start) {
      const { left, top, width, height } = card.getBoundingClientRect();
      if (!width || !height) return;
      const x = (start.x - window.scrollX - left) / width;
      const y = (start.y - window.scrollY - top) / height;
      origin = `${x * 100}% ${y * 100}%`;
      hover.set(1);
      schedule();
    }
    if (latest) {
      const { left, top, width, height } = inner.getBoundingClientRect();
      if (width && height) tilt((latest.x - left) / width, (latest.y - top) / height);
    }
  };

  return {
    enter(pageX: number, pageY: number) {
      entry = { x: pageX, y: pageY };
      frame.read(readPointer);
    },
    move(x: number, y: number) {
      pointer = { x, y };
      frame.read(readPointer);
    },
    leave() {
      cancelFrame(readPointer);
      entry = pointer = undefined;
      tilt(0.5, 0.5);
      hover.set(0);
    },
    destroy() {
      cancelFrame(readPointer);
      for (const spring of springs) spring.destroy();
      cancelFrame(paint);
      preview.style.removeProperty("clip-path");
      image.style.removeProperty("transform");
      glare.style.removeProperty("transform");
    },
  };
}
