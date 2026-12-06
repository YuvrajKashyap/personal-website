/** Blur radii (as filter: blur px) of the three painted focus stages. */
const SOFT_BLUR = 7;
const MID_BLUR = 3;

type Stage = Readonly<{ soft: number; mid: number; sharp: number }>;

/**
 * How visible each painted copy is for a word `t` of the way through its read
 * (0 = untouched, 1 = read).
 *
 * The word fades from 10% to full strength while its blur eases from 7px to
 * nothing. Rather than repainting a new blur every frame, three copies are
 * painted once (7px, 3px and sharp) and the blur in between is a crossfade
 * from one to the next. Each copy stacks over the blurrier one, so its
 * opacity is solved to keep the pair at the word's overall strength:
 * top + under * (1 - top) = strength.
 */
export function focusStage(t: number): Stage {
  const p = Math.min(1, Math.max(0, t));
  const strength = 0.1 + 0.9 * p;
  const blur = SOFT_BLUR * (1 - p);

  if (blur >= MID_BLUR) {
    const toward = (SOFT_BLUR - blur) / (SOFT_BLUR - MID_BLUR);
    const mid = strength * toward;
    return { soft: under(strength, mid), mid, sharp: 0 };
  }

  const toward = (MID_BLUR - blur) / MID_BLUR;
  const sharp = strength * toward;
  return { soft: 0, mid: under(strength, sharp), sharp };
}

/** The opacity a lower copy needs so that, under `top`, the pair reaches `strength`. */
function under(strength: number, top: number) {
  if (top >= 1) return 0;
  return Math.min(1, Math.max(0, (strength - top) / (1 - top)));
}
