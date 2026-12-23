export const closed = 46,
  lifted = 246;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Local distances are measured inwards from the original bottom-right corner.
// The crease bisects the path from that corner to the tip being held.
export function geometry(distance: number, skew: number) {
  const dx = distance + skew,
    dy = distance - skew;
  const half = (dx * dx + dy * dy) / 2;
  const x = half / dx,
    y = half / dy;
  const bend = Math.min(13, distance * 0.106);
  const path = [
    'M',
    -x,
    0,
    'Q',
    -(x + dx) / 2 + bend,
    -dy * 0.49,
    -dx,
    -dy,
    'Q',
    -dx * 0.49,
    -(y + dy) / 2 + bend,
    0,
    -y,
    'Z',
  ].join(' ');
  return { x, y, dx, dy, path };
}
