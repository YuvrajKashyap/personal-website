import { cancelFrame, frame, springValue } from "motion/react";

const TILT_SPRING = { stiffness: 240, damping: 20, mass: 0.55 };

/** The resting cover and keyboard preview work in CSS. Only a card that
 * actually gets hovered needs springs, and it keeps them for reversals. */
export function createPreviewMotion(card: HTMLElement) {
  const preview = card.querySelector<HTMLElement>(".project-tile-preview");
  const image = preview?.querySelector("img");
  const glare = card.querySelector<HTMLElement>(".project-tile-glare");
  if (!preview || !image || !glare) return;

  const hover = springValue<number>(0, { stiffness: 150, damping: 25 });
  const shiftX = springValue<number>(0, TILT_SPRING);
  const shiftY = springValue<number>(0, TILT_SPRING);
  const rotateX = springValue<number>(0, TILT_SPRING);
  const rotateY = springValue<number>(0, TILT_SPRING);
  const springs = [hover, shiftX, shiftY, rotateX, rotateY];
  let origin = "50% 50%";
  let glarePosition = origin;

  const paint = () => {
    const amount = Math.max(0, Math.min(1, hover.get()));
    // 175% clears the far corner even when entering at the opposite edge.
    preview.style.clipPath = `circle(${175 * amount}% at ${origin})`;
    image.style.transform = `perspective(900px) translateX(${shiftX.get()}px) translateY(${shiftY.get()}px) scale(${1.18 - 0.12 * amount}) rotateX(${rotateX.get()}deg) rotateY(${rotateY.get()}deg)`;
    glare.style.background = `radial-gradient(340px circle at ${glarePosition}, rgb(255 244 214 / 0.16), transparent 60%)`;
  };
  const schedule = () => frame.render(paint);
  for (const spring of springs) spring.on("change", schedule);

  const move = (x: number, y: number) => {
    glarePosition = `${x * 100}% ${y * 100}%`;
    const horizontal = Math.max(-1, Math.min(1, 2 * x - 1));
    const vertical = Math.max(-1, Math.min(1, 2 * y - 1));
    shiftX.set(-9 * horizontal);
    shiftY.set(-9 * vertical);
    rotateX.set(-6 * vertical);
    rotateY.set(7 * horizontal);
    schedule();
  };

  return {
    move,
    enter(x: number, y: number) {
      origin = `${x * 100}% ${y * 100}%`;
      hover.set(1);
      schedule();
    },
    leave() {
      move(0.5, 0.5);
      hover.set(0);
    },
    destroy() {
      for (const spring of springs) spring.destroy();
      cancelFrame(paint);
      preview.style.removeProperty("clip-path");
      image.style.removeProperty("transform");
      glare.style.removeProperty("background");
    },
  };
}
