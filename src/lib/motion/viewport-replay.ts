// Observe the stationary box, never the element that tips or slides inside it.
// An offscreen exit cancels all pending delays. Either edge can start a fresh
// entrance without a scroll handler, layout reads or a React state update.
type Kind = "card" | "role" | "heading";
const watched = new Map<HTMLElement, Kind>();
let observer: IntersectionObserver | undefined;
const skillStarts = new WeakMap<HTMLElement, number>();

function resetSkills(role: HTMLElement) {
  window.clearTimeout(skillStarts.get(role));
  skillStarts.delete(role);
  delete role.dataset.skills;
}

function update(records: IntersectionObserverEntry[]) {
  let lastRow: number | undefined;
  let column = 0;
  for (const record of records) {
    const target = record.target as HTMLElement;
    const kind = watched.get(target);
    if (!kind) continue;
    if (!record.isIntersecting) {
      if (kind === "role") resetSkills(target);
      target.dataset.reveal = "away";
      continue;
    }

    const box = record.boundingClientRect;
    // The observer includes the approach margin. A jump into the real
    // viewport should already be readable, even for a short heading.
    const visible = Math.min(window.innerHeight, box.bottom) - Math.max(0, box.top);
    if (visible > 32 || (box.top >= 0 && box.bottom <= window.innerHeight)) {
      if (kind === "role") resetSkills(target);
      target.dataset.reveal = "shown";
      continue;
    }

    if (kind === "card") {
      column = box.top === lastRow ? column + 1 : 0;
      lastRow = box.top;
      target.style.setProperty("--card-delay", `${40 + 50 * column}ms`);
    } else if (kind === "role") {
      // The skills begin 700ms into the body wipe. Don't put a whole row of
      // delayed springs on the compositor for every role we just fly past.
      resetSkills(target);
      const timer = window.setTimeout(() => {
        skillStarts.delete(target);
        target.dataset.skills = "";
      }, 1160);
      skillStarts.set(target, timer);
    }
    target.dataset.reveal = "enter";
  }
}

function observeEntrance(target: HTMLElement, kind: Kind) {
  if (typeof IntersectionObserver === "undefined") return;
  observer ??= new IntersectionObserver(update, { rootMargin: "88px 0px" });
  watched.set(target, kind);
  observer.observe(target);
  return () => {
    observer?.unobserve(target);
    watched.delete(target);
    if (kind === "role") resetSkills(target);
    delete target.dataset.reveal;
    if (kind === "card") target.style.removeProperty("--card-delay");
    if (watched.size === 0) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}

export function observeCard(entrance: HTMLDivElement) {
  if (entrance.parentElement) return observeEntrance(entrance.parentElement, "card");
}

export function observeRole(role: HTMLElement) {
  return observeEntrance(role, "role");
}

export function observeHeading(title: HTMLSpanElement) {
  return observeEntrance(title, "heading");
}
