import assert from "node:assert/strict";
import test from "node:test";

const { observeCard, observeRole, observeHeading } = await import(
  new URL("./viewport-replay.ts", import.meta.url).href
) as typeof import("./viewport-replay");

function item() {
  const style = new Map<string, string>();
  return {
    dataset: {} as Record<string, string>,
    style: {
      setProperty: (key: string, value: string) => style.set(key, value),
      removeProperty: (key: string) => style.delete(key),
      getPropertyValue: (key: string) => style.get(key),
    },
  } as unknown as HTMLElement;
}

test("one observer replays visible rows, cancels pending chips and releases unmounted content", t => {
  let notify: (entries: object[]) => void;
  let observers = 0;
  let disconnected = 0;
  const pending = new Map<number, () => void>();
  let serial = 0;
  const targets = new Set<HTMLElement>();
  class Observer {
    constructor(callback: typeof notify, options: IntersectionObserverInit) {
      assert.equal(options.rootMargin, "88px 0px");
      notify = callback;
      observers++;
    }
    observe(element: HTMLElement) { targets.add(element); }
    unobserve(element: HTMLElement) { targets.delete(element); }
    disconnect() { disconnected++; }
  }

  for (const [name, value] of Object.entries({
    IntersectionObserver: Observer,
    window: {
      innerHeight: 680,
      setTimeout(fn: () => void) {
        pending.set(++serial, fn);
        return serial;
      },
      clearTimeout(id: number) { pending.delete(id); },
    },
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else Reflect.deleteProperty(globalThis, name);
    });
  }

  const role = item();
  const title = item();
  const tiles = [item(), item(), item()];
  const release = [
    observeHeading(title), observeRole(role),
    ...tiles.map(parentElement => observeCard({ parentElement } as HTMLDivElement)),
  ];
  assert.equal(observers, 1);
  assert.equal(targets.size, 5);
  const edge = (target: HTMLElement, top: number, height = 4) => ({
    target, isIntersecting: height > 0,
    boundingClientRect: { top, bottom: top + height }, intersectionRect: { height },
  });
  notify!([edge(role, 700), edge(title, 700), edge(tiles[0], 700), edge(tiles[1], 700), edge(tiles[2], 910)]);
  assert.equal(role.dataset.reveal, "enter");
  assert.equal(title.dataset.reveal, "enter");
  assert.deepEqual(tiles.map(t => t.style.getPropertyValue("--card-delay")), ["40ms", "90ms", "40ms"]);
  assert.equal(pending.size, 1);

  notify!([edge(role, -640, 0), edge(title, -200, 0)]);
  assert.equal(pending.size, 0);
  assert.equal(role.dataset.reveal, "away");
  assert.equal(title.dataset.reveal, "away");
  notify!([edge(role, -410), edge(title, -96)]);
  assert.equal(role.dataset.reveal, "enter");
  assert.equal(title.dataset.reveal, "enter");
  for (const run of pending.values()) run();
  pending.clear();
  assert.equal(role.dataset.skills, "");
  notify!([edge(role, 920, 0), edge(role, 90, 205)]);
  assert.equal(role.dataset.reveal, "shown");
  assert.equal(role.dataset.skills, undefined);
  assert.equal(pending.size, 0);
  notify!([edge(title, 316, 18), edge(tiles[0], 200, 260)]);
  assert.equal(title.dataset.reveal, "shown");
  assert.equal(tiles[0].dataset.reveal, "shown");
  release.forEach(stop => stop?.());
  assert.equal(targets.size, 0);
  assert.equal(disconnected, 1);
  assert.equal(pending.size, 0);
  notify!([edge(role, 18)]);
  assert.equal(role.dataset.reveal, undefined);
});
