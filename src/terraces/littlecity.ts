// Little City (MIT) • Copyright (c) 2026 Derek Yao and contributors.
// See public/littlecity-LICENSE.txt. Adapted from yaoderek/littlecity:
// src/life/people/track.ts (blob 9410c80ba5488200f9bf31e6a1623153a17da9df)
// src/life/town/chains/harvest.ts (blob 4bb865059f063f8d92fa64362214ee435dc31531)
// The source graph is replaced by three-dimensional paths along terrace banks.
export interface Track {
  /** Samples: position and floor height, every STEP or so along the line. */
  x: number[];
  y: number[];
  z: number[];
  /** Arc length at each sample. */
  s: number[];
  length: number;
  /** The last sample is the first (a loop). */
  loop: boolean;
  /** The graph node of each sample's cell. */
  node: number[];
}

export function track(points: [number, number, number][]): Track {
  const t: Track = { x: [], y: [], z: [], s: [], node: [], length: 0, loop: false };
  for (const [x, y, z] of points) {
    const k = t.x.length;
    if (k) {
      const d = Math.hypot(x - t.x[k - 1], y - t.y[k - 1], z - t.z[k - 1]);
      if (d < 1e-6) continue;
      t.length += d;
    }
    t.x.push(x);
    t.y.push(y);
    t.z.push(z);
    t.s.push(t.length);
    t.node.push(k);
  }
  return t;
}
export interface TrackPoint {
  x: number;
  y: number;
  z: number;
  /** Unit direction of travel (increasing s). */
  dx: number;
  dz: number;
  node: number;
}

/** Where the track is at arc length s (wrapped on a loop, clamped otherwise). */
export function trackAt(t: Track, s: number, out: TrackPoint): TrackPoint {
  if (t.loop) s = ((s % t.length) + t.length) % t.length;
  else s = Math.max(0, Math.min(t.length, s));
  // Binary search for the segment.
  let lo = 0,
    hi = t.s.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t.s[mid]! <= s) lo = mid;
    else hi = mid;
  }
  const seg = t.s[hi]! - t.s[lo]! || 1;
  const k = Math.max(0, Math.min(1, (s - t.s[lo]!) / seg));
  out.x = t.x[lo]! + (t.x[hi]! - t.x[lo]!) * k;
  out.y = t.y[lo]! + (t.y[hi]! - t.y[lo]!) * k;
  out.z = t.z[lo]! + (t.z[hi]! - t.z[lo]!) * k;
  // The direction from a little behind to a little ahead: smooth through the samples' corners.
  const a = sample(t, s - 0.08),
    b = sample(t, s + 0.08);
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const len = Math.hypot(dx, dz) || 1;
  out.dx = dx / len;
  out.dz = dz / len;
  out.node = k < 0.5 ? t.node[lo]! : t.node[hi]!;
  return out;
}

function sample(t: Track, s: number): [number, number] {
  if (t.loop) s = ((s % t.length) + t.length) % t.length;
  else s = Math.max(0, Math.min(t.length, s));
  let lo = 0,
    hi = t.s.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t.s[mid]! <= s) lo = mid;
    else hi = mid;
  }
  const k = Math.max(0, Math.min(1, (s - t.s[lo]!) / (t.s[hi]! - t.s[lo]! || 1)));
  return [t.x[lo]! + (t.x[hi]! - t.x[lo]!) * k, t.z[lo]! + (t.z[hi]! - t.z[lo]!) * k];
}

/** The arc length of the sample nearest a point. */
export function nearestOnTrack(t: Track, x: number, z: number): number {
  let best = 0,
    bestD = Infinity;
  for (let i = 0; i < t.x.length; i++) {
    const d = (t.x[i]! - x) ** 2 + (t.z[i]! - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = t.s[i]!;
    }
  }
  return best;
}

/** Sheaves a finished cell gives. */
export const SHEAVES = 3;

// A staggered sweep across the curved paddy, measured by distance along its centre.
export function sweep(
  now: number,
  since: number,
  mow: number,
  RICE_ROWS: number,
  had: number,
  fromN: boolean,
) {
  const rows = Math.min(RICE_ROWS, Math.floor(((now - since) / mow) * (RICE_ROWS + 1)));
  const edge = fromN ? Math.max(rows, had) / RICE_ROWS : 1 - Math.max(rows, had) / RICE_ROWS;
  return { rows: Math.max(rows, had), edge };
}
