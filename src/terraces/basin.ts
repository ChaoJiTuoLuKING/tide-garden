import { random } from '../config/scene';

export const STEPS = 16,
  WEST = -29,
  EAST = 29,
  CREST = 0.255,
  SPILL = 0.195,
  SILL = 0.035;
const { sin, cos, abs, max, min } = Math;
// x runs along a contour. All plots sharing a riser sample exactly the same curve.
export function line(r: number, x: number) {
  const f = (t: number) =>
    2.05 * (t - 8) +
    3.08 * sin(x * 0.24 + 0.79 * sin(t * 0.29) + 0.39) +
    1.81 * sin(x * 0.46 - t * 0.285 + 1.31) +
    0.4 * sin(x * 0.89 + 0.41 * t) +
    0.106 * sin(x * 1.75 - t * 0.43) +
    1.45 * sin(t * 0.284 + x * 0.121);
  return f(r);
}
export function altitude(r: number) {
  return (STEPS - 1 - r) * 0.605 + 0.29 * sin(r * 0.86 + 0.4);
}
export interface Plot {
  id: number;
  row: number;
  left: number;
  right: number;
  y: number;
  area: number;
  depth: number;
  rice: number;
  inlets: Port[];
  outlets: Port[];
  trees: number[];
}
export interface Port {
  id: number;
  above: number;
  below: number;
  lo: number;
  hi: number;
  x: number;
  home: number;
  open: boolean;
  flow: number;
}
export type Action = 'supply' | 'cut' | 'mend' | 'rice' | 'tree' | 'look';
export type FarmState = {
  fields: [number, number, number[]][];
  ports: [number, boolean][];
  harvest: number;
  job?: [number, number];
};
export function at(p: Plot, x: number, v: number) {
  return line(p.row, x) * (1 - v) + line(p.row + 1, x) * v;
}
export function shrubBank(p: Plot) {
  return p.id % 5 === 1 || p.id % 11 === 2;
}
export function footpath(p: Plot) {
  return (
    !shrubBank(p) &&
    Math.abs(p.left) < 16 &&
    p.id % 3 === 0 &&
    line(p.row + 1, p.left) - line(p.row, p.left) > 1.92
  );
}
export class Valley {
  fields: Plot[] = [];
  rows: Plot[][] = [];
  ports: Port[] = [];
  harvest = 0;
  job?: [number, number];
  change: Float64Array;
  constructor() {
    const rng = random(48391);
    for (let row = 0; row < STEPS; row++) {
      const n = [4, 5, 4, 3, 5, 4, 4, 3, 4, 5, 3, 4, 5, 4, 3, 4][row],
        cells: Plot[] = [];
      let left = WEST;
      for (let c = 0; c < n; c++) {
        const right =
          c === n - 1 ? EAST : WEST + ((EAST - WEST) * (c + 1 + 0.44 * (rng() - 0.5))) / n;
        const dx = (right - left) / 128;
        let area = 0;
        for (let k = 0; k < 128; k++) {
          const x = left + dx * (k + 0.5);
          area += dx * max(0.15, line(row + 1, x) - line(row, x) - 0.32);
        }
        const planted =
          sin((left + right) * 0.167 + row * 0.49) + 0.71 * cos(row * 1.33 + c * 2) > 0.37;
        const stage = planted ? 0.36 + 0.6 * rng() : 0;
        const rice = stage > 0.81 || (stage > 0.4 && row === 9) ? 1 : stage;
        const depth =
          row === 0 ? 0.158 : planted ? 0.065 : rng() < 0.13 ? 0.009 : 0.084 + rng() * 0.074;
        const p: Plot = {
          id: this.fields.length,
          row,
          y: altitude(row),
          left,
          right,
          area,
          depth,
          rice,
          trees: [],
          inlets: [],
          outlets: [],
        };
        cells.push(p);
        this.fields.push(p);
        left = right;
      }
      this.rows.push(cells);
    }
    const add = (a: Plot, b: Plot | undefined, lo: number, hi: number) => {
      const x = lo + (hi - lo) * (0.18 + 0.64 * rng());
      const port = {
        id: this.ports.length,
        above: a.id,
        below: b?.id ?? -1,
        lo,
        hi,
        x,
        home: x,
        open: false,
        flow: 0,
      };
      this.ports.push(port);
      a.outlets.push(port);
      b?.inlets.push(port);
    };
    for (const a of this.fields) {
      if (a.row === STEPS - 1) add(a, undefined, a.left + 0.62, a.right - 0.62);
      else
        for (const b of this.rows[a.row + 1]) {
          const lo = max(a.left, b.left) + 0.55,
            hi = min(a.right, b.right) - 0.55;
          if (hi - lo > 0.21) add(a, b, lo, hi);
        }
    }
    this.change = new Float64Array(this.fields.length);
    // A pre-irrigated reach make visible headwater streams at the start.
    for (const row of this.rows.slice(1, 7)) {
      const p = row.find((p) => p.left < -4 && p.right > -4)!;
      this.closest(p.inlets, -4).open = true;
    }
  }
  closest(ports: Port[], x: number) {
    return ports.reduce((a, b) =>
      abs(min(b.hi, max(b.lo, x)) - x) < abs(min(a.hi, max(a.lo, x)) - x) ? b : a,
    );
  }
  position(port: Port, x: number) {
    const p = this.fields[port.above];
    const u = min(port.hi, max(port.lo, x));
    // Each tree must clear the existing spill lip. Fall back to that safe lip
    // if the player taps a trunk when moving the outlet.
    return p.trees.some((t) => abs(t - u) < 0.5) ? port.x : u;
  }
  feed(p: Plot, x: number) {
    const changed: Port[] = [];
    while (p.row > 0) {
      const port = this.closest(p.inlets, x);
      if (!port.open) {
        port.open = true;
        port.x = this.position(port, x);
        changed.push(port);
      }
      p = this.fields[port.above];
      x = port.x;
    }
    return changed;
  }
  cut(p: Plot, x: number) {
    const port = this.closest(p.outlets, x);
    port.x = this.position(port, x);
    port.open = true;
    return port;
  }
  mend(p: Plot, x: number) {
    const active = p.outlets.filter((o) => o.open);
    if (!active.length) return false;
    const e = active.reduce((a, b) => (abs(a.x - x) < abs(b.x - x) ? a : b));
    e.open = false;
    return true;
  }
  volume() {
    return this.fields.reduce((sum, p) => sum + p.depth * p.area, 0);
  }
  // Finite volume per level field. Each shared sill transfers water once, after
  // computing every head from the same snapshot. No instantaneous pass-through.
  advance(dt: number, rain = false, supply = true) {
    if (dt <= 0) return { input: 0, runoff: 0, loss: 0 };
    const delta = this.change;
    delta.fill(0);
    let input = 0,
      runoff = 0,
      loss = 0;
    for (const p of this.fields) {
      // Supply is throttled by the inlet lip and limited by the mountain channel.
      const incoming =
        dt *
        ((p.row === 0 && supply ? min(0.92, max(0, 0.174 - p.depth) * p.area * 1.16) : 0) +
          (rain ? 0.0024 * p.area : 0));
      const seep = min(p.depth * p.area, p.area * dt * (p.rice ? 0.000199 : 0.000122));
      input += incoming;
      loss += seep;
      delta[p.id] += incoming - seep;
      const free = p.depth * p.area - seep;
      let total = 0;
      for (const e of p.outlets) {
        const next = this.fields[e.below];
        const sill = e.open ? SILL : SPILL;
        const head = max(
          0,
          p.y + p.depth - max(p.y + sill, next ? next.y + next.depth : -Infinity),
        );
        // Narrow irrigation cut, plus overtopping along a wider grassed spill lip.
        const extra = max(0, head + sill - CREST);
        e.flow =
          (e.open ? 9 : 18) * Math.pow(head, 1.5) + 34 * (e.hi - e.lo + 1) * Math.pow(extra, 1.5);
        total += e.flow;
      }
      const k = total > 0 ? min(1, free / (total * dt)) : 1;
      for (const e of p.outlets) {
        e.flow *= k;
        const transfer = dt * e.flow;
        delta[p.id] -= transfer;
        if (e.below < 0) runoff += transfer;
        else delta[e.below] += transfer;
      }
    }
    for (const p of this.fields) {
      p.depth = max(0, p.depth + delta[p.id] / p.area);
      if (p.rice > 0 && p.depth > 0.012 && p.depth < 0.205) p.rice = min(1, p.rice + dt / 92);
    }
    return { input, runoff, loss };
  }
  state(): FarmState {
    return {
      fields: this.fields.map((p) => [p.depth, p.rice, [...p.trees]]),
      ports: this.ports.map((p) => [p.x, p.open]),
      harvest: this.harvest,
      job: this.job ? [...this.job] : undefined,
    };
  }
  restore(s: FarmState) {
    if (
      s.fields.length !== this.fields.length ||
      s.ports.length !== this.ports.length ||
      !s.fields.every(
        ([d, r, t], i) =>
          Number.isFinite(d) &&
          d >= 0 &&
          d < 1 &&
          Number.isFinite(r) &&
          r >= 0 &&
          r <= 1 &&
          Array.isArray(t) &&
          t.every(
            (x) => Number.isFinite(x) && x >= this.fields[i].left && x <= this.fields[i].right,
          ),
      ) ||
      !s.ports.every(
        ([x, o], i) =>
          Number.isFinite(x) &&
          x >= this.ports[i].lo &&
          x <= this.ports[i].hi &&
          typeof o === 'boolean',
      )
    )
      return;
    this.fields.forEach((p, i) => {
      [p.depth, p.rice] = s.fields[i];
      p.trees = [...s.fields[i][2]];
    });
    this.ports.forEach((p, i) => {
      [p.x, p.open] = s.ports[i];
      p.flow = 0;
    });
    this.harvest = Number.isSafeInteger(s.harvest) && s.harvest >= 0 ? s.harvest : 0;
    this.job =
      s.job && this.fields[s.job[0]]?.rice === 1 && Number.isFinite(s.job[1]) && s.job[1] >= 0
        ? [...s.job]
        : undefined;
  }
}
