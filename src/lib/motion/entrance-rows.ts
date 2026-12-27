/**
 * Large jumps finish the stagger as soon as the leading rows reach their
 * cutoff. Rows further down can never be seen animating. Measure untransformed
 * sibling positions on resize, then arm the next entrance while offscreen.
 * Changing the selection mid-entrance would restart delayed animations.
 */
export function armEntranceRows(rows: HTMLElement[], visibleDepth: number) {
  const top = rows[0]?.offsetTop ?? 0;
  // Leave space for the role's negative margin, node glow and rounding.
  const firstBelow = rows.findIndex((row) => row.offsetTop - top > visibleDepth + 48);
  rows.forEach((row, index) => {
    row.toggleAttribute("data-skip-entrance", firstBelow >= 0 && index >= firstBelow);
  });
}
