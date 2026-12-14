import { Town, type Plan } from './town';
import { brush, stamps, type Mode, type Point } from '../config/scene';
import { Valley, CREST, SPILL, SILL, line, type FarmState, type Plot } from './basin';

const { min, max, abs, hypot, round } = Math;
export const bands = 12;
export type Tool = Mode | 'rice' | 'supply';
export type Brush = { mode: Tool; size: number; level: number; color: number; yaw: number };
export type Item = { mode: Mode; p: Point; id: number; color: number; yaw: number; open: boolean };
export type Tile = { p: Plot; start: number; nx: number; dx: number; end: number };
export type Snapshot = { farm: FarmState; surface: Float32Array; items: Item[]; town: Plan };
export const radius = (o: Brush) =>
  o.mode === 'rice' || o.mode === 'supply'
    ? 0.35
    : brush(o.mode, o.size) *
      (o.mode === 'dig' ? 1.56 : o.mode === 'pond' ? 1.28 : o.mode === 'wall' ? 1.42 : 1.1);
export function encode(s: Snapshot) {
  const a = new Uint8Array(s.surface.buffer, s.surface.byteOffset, s.surface.byteLength);
  let str = '';
  for (let i = 0; i < a.length; i += 16384) str += String.fromCharCode(...a.subarray(i, i + 16384));
  return JSON.stringify({ ...s, surface: btoa(str) });
}
export function decode(data: string): Snapshot {
  const state = JSON.parse(data);
  state.surface = new Float32Array(
    Uint8Array.from(atob(state.surface), (ch) => ch.charCodeAt(0)).buffer,
  );
  return state;
}
// Each strip has its own width. Volumes, not depths, pass between unequal cells.
// The final row of each strip drains over a sill into the next terrace.
export class Earth {
  town = new Town();
  tiles: Tile[] = [];
  items: Item[] = [];
  length = 0;
  x: Float32Array;
  z: Float32Array;
  area: Float32Array;
  floor: Float32Array;
  bed: Float32Array;
  water: Float32Array;
  lip: Float32Array;
  side: Float32Array;
  original: Float32Array;
  across: Int32Array;
  down: Int32Array;
  fx: Float32Array;
  fz: Float32Array;
  falls: Float32Array;
  delta: Float64Array;
  elapsed = 0;
  input = 0;
  loss = 0;
  runoff = 0;
  constructor(readonly v: Valley) {
    for (const p of v.fields) {
      const nx = Math.ceil((p.right - p.left) / 0.155) + 1;
      const start = this.length;
      this.length += nx * (bands + 1);
      this.tiles.push({ p, start, nx, dx: (p.right - p.left) / (nx - 1), end: this.length });
    }
    const make = () => new Float32Array(this.length);
    this.x = make();
    this.z = make();
    this.area = make();
    this.floor = make();
    this.bed = make();
    this.water = make();
    this.lip = make();
    this.original = make();
    this.side = make();
    this.fx = make();
    this.fz = make();
    this.falls = make();
    this.delta = new Float64Array(this.length);
    this.across = new Int32Array(this.length).fill(-1);
    this.down = new Int32Array(this.length).fill(-1);
    for (const { p, nx, start, dx } of this.tiles) {
      for (let j = 0; j < nx; j++) {
        const x = p.left + j * dx,
          z0 = line(p.row, x) + 0.195,
          z1 = line(p.row + 1, x) - 0.086;
        const below = v.rows[p.row + 1]?.find((t) => x >= t.left - 1e-6 && x <= t.right + 1e-6);
        for (let k = 0; k <= bands; k++) {
          const i = start + j + nx * k;
          this.x[i] = x;
          this.z[i] = z0 + ((z1 - z0) * k) / bands;
          this.floor[i] = p.y;
          this.area[i] = (((z1 - z0) * dx) / (bands + 1)) * (j === 0 || j === nx - 1 ? 0.5 : 1);
          this.water[i] = p.depth;
          if (j < nx - 1) this.across[i] = i + 1;
          else if (p.right < 29) {
            const next = this.tiles[p.id + 1];
            this.across[i] = next.start + k * next.nx;
            this.side[i] = 0.307;
          }
          if (k < bands) this.down[i] = i + nx;
          else {
            let h = CREST;
            for (const e of p.outlets) if (abs(e.x - x) < 0.17) h = e.open ? SILL : SPILL;
            this.original[i] = this.lip[i] = h;
            if (below) this.down[i] = this.index(below.id, x, 0);
          }
        }
      }
    }
  }
  index(id: number, x: number, fraction: number) {
    const { p, start, nx, dx } = this.tiles[id];
    return (
      start +
      min(nx - 1, max(0, round((x - p.left) / dx))) +
      min(bands, max(0, round(fraction * bands))) * nx
    );
  }
  cell(id: number, x: number, z: number) {
    const r = this.tiles[id].p.row,
      a = line(r, x) + 0.195;
    return this.index(id, x, (z - a) / (line(r + 1, x) - 0.086 - a));
  }
  snapshot(): Snapshot {
    const surface = new Float32Array(this.length * 4);
    [this.bed, this.water, this.lip, this.side].forEach((a, i) => surface.set(a, this.length * i));
    return {
      farm: this.v.state(),
      surface,
      town: this.town.snapshot(),
      items: this.items.map((o) => ({ ...o })),
    };
  }
  restore(s: Snapshot) {
    if (
      s.surface.length !== 4 * this.length ||
      !s.surface.every((n) => Number.isFinite(n) && n >= -1 && n < 32) ||
      !Array.isArray(s.items) ||
      !s.items.every(
        (o) =>
          this.tiles[o.id] &&
          stamps.includes(o.mode) &&
          o.p.length === 2 &&
          o.p.every(Number.isFinite),
      )
    )
      throw Error('Invalid terrace state');
    this.v.restore(s.farm);
    this.town.restore(s.town ?? new Town().snapshot());
    [this.bed, this.water, this.lip, this.side].forEach((a, i) =>
      a.set(s.surface.subarray(this.length * i, this.length * (i + 1))),
    );
    this.items = s.items.map((o) => ({ ...o }));
    this.fx.fill(0);
    this.fz.fill(0);
    this.falls.fill(0);
    this.elapsed = 0;
  }
  volume() {
    let sum = 0;
    for (let i = 0; i < this.length; i++) sum += this.water[i] * this.area[i];
    return sum;
  }
  // Damped, signed edge flux. A cell can release at most 1/4 of its volume on
  // each of its four faces per step. Downhill links use a shared weir head.
  step(rain: boolean, supply: boolean) {
    const { area, water: h, bed: b, across, down, side, delta, fx, fz, falls, lip, floor } = this;
    const dt = 1 / 54;
    delta.fill(0);
    for (const { p, start, end, nx } of this.tiles) {
      const leak = p.rice ? 0.000199 : 0.000122;
      for (let i = start; i < end; i++) {
        const a = area[i],
          w = h[i],
          head = b[i] + w,
          stored = w * a;
        const add =
          dt *
          ((rain ? 0.0024 * a : 0) +
            (supply &&
            p.row === 0 &&
            i < start + nx &&
            abs(this.x[i] - (p.left + p.right) * 0.5) < 0.55
              ? min(0.21, max(0, 0.175 - head) * 3.6)
              : 0));
        const seep = min(stored * 0.025, dt * leak * a);
        this.input += add;
        this.loss += seep;
        let d = add - seep;
        const right = across[i];
        if (right >= 0) {
          const other = h[right] + b[right];
          const high = side[i] !== 0 ? side[i] : -1;
          let q =
            fx[i] * 0.816 + 0.174 * (max(head, high) - max(other, high)) * min(a, area[right]);
          q =
            q > 0
              ? min(q, 0.237 * a * min(w, max(0, head - high)))
              : max(q, -0.237 * area[right] * min(h[right], max(0, other - high)));
          fx[i] = q;
          d -= q;
          delta[right] += q;
        }
        const j = down[i];
        if (i < end - nx) {
          let q = fz[i] * 0.816 + 0.174 * (head - b[j] - h[j]) * a;
          q = min(0.237 * stored, max(-0.237 * area[j] * h[j], q));
          fz[i] = q;
          d -= q;
          delta[j] += q;
        } else {
          const sill = max(lip[i], j < 0 ? -1 : floor[j] - floor[i] + b[j] + h[j]);
          const over = max(0, head - sill);
          const q = min(0.237 * stored, 0.14 * over * Math.sqrt(over) * 0.29);
          if (j >= 0) delta[j] += q;
          else this.runoff += q;
          d -= q;
          falls[i] = q / dt;
        }
        delta[i] += d;
      }
    }
    for (const { p, start, end } of this.tiles) {
      let total = 0,
        sum = 0;
      for (let i = start; i < end; i++) {
        h[i] = max(0, h[i] + delta[i] / area[i]);
        if (abs(b[i]) < 0.031) {
          total += area[i];
          sum += area[i] * h[i];
        }
      }
      p.depth = total ? sum / total : 0;
      if (p.rice > 0 && p.depth > 0.012 && p.depth < 0.205) p.rice = min(1, p.rice + dt / 92);
    }
  }
  advance(dt: number, rain = false, supply = true) {
    this.elapsed += dt;
    while (this.elapsed >= 1 / 54) {
      this.step(rain, supply);
      this.elapsed -= 1 / 54;
    }
  }
  // A continuous brush segment is applied as a capsule in world space. A second
  // pass uses min/max so pointer sampling frequency cannot change excavation depth.
  paint(o: Brush, [x, z]: Point, [u, w]: Point) {
    const r = radius(o),
      vx = u - x,
      vz = w - z,
      l = vx * vx + vz * vz || 1;
    const dist = (a: number, c: number) => {
      const t = min(1, max(0, ((a - x) * vx + (c - z) * vz) / l));
      return hypot(a - x - t * vx, c - z - t * vz);
    };
    const dig = o.mode === 'dig' || o.mode === 'pond',
      fill = o.mode === 'wall' || o.mode === 'raise',
      erase = o.mode === 'erase';
    const high = o.mode === 'wall' ? [0.135, 0.37, 0.68][o.level] : [0.28, 0.61, 1.09][o.level];
    const low = o.mode === 'pond' ? -0.21 : -0.112;
    let changed = false;
    if (erase || dig || fill) {
      this.items = this.items.filter((t) => {
        if (
          dist(...t.p) > r + (t.mode === 'castle' ? 0.68 : 0.21) ||
          (!erase && t.mode === 'bridge')
        )
          return true;
        this.foundation(t, true);
        changed = true;
        return false;
      });
    }
    for (const { p, start, end, nx } of this.tiles) {
      if (p.right < min(x, u) - r || p.left > max(x, u) + r) continue;
      if (erase || dig || fill)
        p.trees = p.trees.filter((a) => {
          if (dist(a, line(p.row + 1, a)) > r + 0.15) return true;
          changed = true;
          return false;
        });
      for (let i = start; i < end; i++) {
        const a = this.x[i],
          c = this.z[i];
        if (a < min(x, u) - r || a > max(x, u) + r) continue;
        const d = dist(a, c);
        if (d < r) {
          const strength = min(1, (1 - d / r) * (o.mode === 'raise' ? 1.16 : 2.45));
          const prev = this.bed[i];
          const next = dig ? min(prev, low * strength) : fill ? max(prev, high * strength) : 0;
          if (prev !== next) {
            this.bed[i] = next;
            changed = true;
          }
        }
        if (i >= end - nx && dist(a, c + 0.086) < r) {
          const next = dig
            ? low * 0.85
            : fill
              ? max(high, CREST)
              : erase
                ? this.original[i]
                : CREST;
          if (this.lip[i] !== next) {
            this.lip[i] = next;
            changed = true;
          }
        }
        if ((i - start) % nx === nx - 1 && p.right < 29 && d < r) {
          const next = dig ? low * 0.85 : fill ? max(0.307, high) : 0.307;
          if (this.side[i] !== next) {
            this.side[i] = next;
            changed = true;
          }
        }
      }
    }
    return changed;
  }
  foundation(o: Item, remove = false) {
    const [x, z] = o.p,
      t = this.tiles[o.id],
      ca = Math.cos(o.yaw),
      sa = Math.sin(o.yaw);
    if (o.mode === 'bridge' || o.mode === 'flag') return;
    for (let i = t.start; i < t.end; i++) {
      const a = this.x[i] - x,
        c = this.z[i] - z;
      const gate = o.mode === 'gate';
      const along = abs(ca * a - sa * c),
        deep = abs(sa * a + ca * c);
      if (gate ? along > 0.836 || deep > 0.28 : hypot(a, c) > (o.mode === 'castle' ? 1.13 : 0.424))
        continue;
      this.bed[i] = remove ? 0 : gate && o.open && along < 0.415 ? -0.104 : gate ? 0.57 : 0.316;
      if (i >= t.end - t.nx) this.lip[i] = remove ? this.original[i] : this.bed[i];
    }
  }
  place(o: Brush, id: number, x: number, z: number) {
    const nearby = this.items.find(
      (t) => t.mode === 'gate' && hypot(t.p[0] - x, t.p[1] - z) < 0.92,
    );
    if (o.mode === 'gate' && nearby) {
      nearby.open = !nearby.open;
      this.foundation(nearby);
      return nearby.open ? '已提闸 · 水从闸底流过' : '已关闸 · 上游开始蓄水';
    }
    if (o.mode === 'rice' || o.mode === 'supply' || !stamps.includes(o.mode)) return '';
    if (
      this.items.length >= 100 ||
      this.items.some(
        (t) =>
          hypot(t.p[0] - x, t.p[1] - z) <
          (t.mode === 'castle' || o.mode === 'castle' ? 1.42 : 0.78),
      )
    )
      return '';
    const obj: Item = { id, mode: o.mode, p: [x, z], color: o.color, yaw: o.yaw, open: false };
    this.items.push(obj);
    this.foundation(obj);
    return o.mode === 'gate' ? '已落闸 · 再点一次提闸' : '已建好';
  }
  feed(p: Plot, x: number) {
    let count = 0;
    while (p.row > 0) {
      const e = this.v.closest(p.inlets, x);
      const a = this.v.fields[e.above];
      x = min(e.hi, max(e.lo, x));
      const z = line(a.row + 1, x);
      if (
        this.paint(
          { mode: 'dig', size: 0.75, level: 0, color: 0, yaw: 0 },
          [x, z - 0.35],
          [x, z + 0.27],
        )
      )
        count++;
      p = a;
    }
    return count;
  }
}
