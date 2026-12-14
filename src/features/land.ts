import { Water } from './flow';
import {
  islands,
  dist,
  smooth,
  brush,
  radii,
  stamps,
  type Point,
  type Stroke,
  type Mode,
} from '../config/scene';
export const N = 281,
  L = N * N,
  step = 0.1,
  R = ((N - 1) * step) / 2;
export const px = (i: number) => (i % N) * step - R,
  pz = (i: number) => Math.floor(i / N) * step - R;
export function cell(x: number, z: number) {
  return (
    Math.max(0, Math.min(N - 1, Math.round((x + R) / step))) +
    N * Math.max(0, Math.min(N - 1, Math.round((z + R) / step)))
  );
}
export const width = 10.48,
  lengthZ = 9.73;
export function shoreline(x: number, z: number, id: number) {
  const a = Math.atan2(z, x);
  return (
    6.45 * (1 - Math.hypot(x / width, (z + 1.38) / lengthZ)) +
    0.38 * Math.sin(5 * a + id * 3) +
    0.21 * Math.cos(8 * a - id) +
    0.147 * Math.sin(x * 2.16 - z * 1.76) +
    0.04 * Math.sin(z * 7 + x * 4) -
    (id === 1
      ? 2.83 * Math.exp(-((x - 0.5) ** 2 + (z - 6.57) ** 2) / 3)
      : id === 2
        ? 1.85 * Math.exp(-((x + 7.5) ** 2 + (z + 1.87) ** 2) / 3)
        : 0.87 * Math.exp(-((x - 3.8) ** 2 + (z - 5.85) ** 2) / 1.65))
  );
}
const field = () => new Float32Array(L);
export class Land {
  cfg;
  base = field();
  shelf = field();
  lake: Point;

  coast = field();
  turf = field();
  hole = field();
  ridge = field();
  castle = field();
  water = new Water(N);
  wet = this.water.depth;
  level = field();
  rise = field();
  pond = field();
  gate = field();
  updateAge = 0;
  wetAge = field();
  targets = new Int32Array(L);
  targetCount = 0;

  moist = field();
  growth = field();

  buf = field();
  items: { mode: Mode; p: Point; color: number; yaw: number; open: boolean }[] = [];
  merlons: { p: Point; yaw: number }[] = [];
  constructor(public id: number) {
    this.cfg = islands[id];
    const {
      spring: [sx, sz],
      mill: [mx, mz],
    } = this.cfg;
    this.lake = [sx, sz - 5.1];
    for (let i = 0; i < L; i++) {
      const x = px(i),
        z = pz(i),
        coast = shoreline(x, z, id);
      this.coast[i] = coast;
      // Two scalloped ledges wrap around the lake. Keep the central saddle open.
      const dx = x - sx,
        dz = z - sz,
        wave = 0.14 * Math.sin(dx * 2.1) + 0.08 * Math.sin(dx * 4 + z);
      const bench = smooth(1.02, 0.956, Math.hypot(dx / 5.7, (dz + 5.05 + wave) / 4.14));
      const crown = smooth(1.05, 0.925, Math.hypot(dx / 2.94, (dz + 5.74 + wave) / 2.42));
      const mesa = Math.max(
        smooth(1.08, 0.91, Math.hypot((x - 5.64) / 2.16, (z + 5.19 + wave) / 1.92)),
        smooth(1.1, 0.89, Math.hypot((x + 7.45) / 1.8, (z + 3.8 + wave) / 1.63)),
      );
      const inland = smooth(0.76, 1.72, coast);
      const rim = smooth(2.09, 1.64, Math.hypot(dx * 0.79, dz + 5.1));
      this.shelf[i] = Math.max(
        4.42 * rim,
        inland * Math.max(2.03 * bench + 2.39 * crown, mesa * 2.85),
      );
      const hill = Math.max(
        smooth(1.65, 0.63, Math.hypot(x - mx, z - mz)),
        smooth(2.4, 0.4, Math.hypot(dx, dz + 1.95)) * 0.13,
      );
      const patch = Math.max(
        hill,
        smooth(2.48, 0.85, Math.hypot((x - sx) * 0.9, z - sz + 0.55)),
        smooth(-2.05, -4.55, z + 0.41 * Math.sin(x * 1.8)),
        smooth(0.54, 1.1, Math.sin(x * 1.1 + id * 2) + Math.cos(z * 1.33 + 4) * 0.35) *
          smooth(2.5, 1.28, coast) *
          0.95,
      );
      const shoreGrass = Math.max(
        smooth(
          1.55,
          0.2,
          Math.hypot((Math.abs(x) - 5.94) * 0.88, z - 3.56 + 0.22 * Math.sin(x * 2)),
        ),
        smooth(1.38, 0.27, Math.hypot((x + 1.44) * 0.79, z - 5.32 + 0.19 * Math.cos(x * 3))),
        smooth(1.33, 0.31, Math.hypot((x + 7.34) * 0.8, z + 0.84 + 0.37 * Math.cos(x * 1.7))),
        smooth(1.18, 0.42, Math.hypot((x - 3.11) * 0.77, z + 2.07 + 0.23 * Math.cos(x * 1.7))),
      );
      const towardsFarm = Math.hypot(x - this.cfg.patch[0], z - this.cfg.patch[1]);
      const glade = Math.hypot(x - this.cfg.wheel[0], z - this.cfg.wheel[1]);
      this.turf[i] =
        Math.max(
          shoreGrass * 0.93,
          patch * (0.19 + 0.81 * smooth(1, 2, glade)),
          0.94 * smooth(1.93, 0.7, towardsFarm),
        ) * smooth(0.38, 1.04, coast);
      const plateau = this.shelf[i];
      if (plateau > 0.2) this.turf[i] = Math.max(this.turf[i], 0.86);
      this.base[i] =
        plateau +
        -0.34 +
        smooth(-0.64, 1.05, coast) *
          (1.02 +
            (id === 0 ? 0.29 * smooth(-0.45, -1.6, z + 0.18 * Math.sin(2 * x)) : 0.105) -
            z * 0.021 +
            hill * 0.67 +
            this.turf[i] * 0.11 +
            0.032 * Math.sin(2 * x + z) +
            0.028 * Math.sin(2.5 * z - x)) -
        Math.min(1, plateau) * (0.28 + (id === 0 ? 0.19 : 0) + 0.024 * Math.max(0, -z));
      if (plateau > 1.9) this.base[i] = Math.max(this.base[i], plateau + 0.72);
    }
    this.reset();
  }
  reset() {
    this.hole.fill(0);
    this.ridge.fill(0);
    this.castle.fill(0);
    this.pond.fill(0);
    this.rise.fill(0);
    this.level.fill(0);
    this.wetAge.fill(0);
    this.items = [];
    this.merlons = [];
    const [x, z] = this.cfg.spring;
    this.paint('dig', [x, z], 1.12);
    this.paint('dig', [x + 0.15, z + 0.42], 0.85);
    if (this.id === 0) {
      // A natural two-tier stream. Leave a broad apron of untouched sand.
      this.stroke({
        mode: 'dig',
        path: [
          [x, z],
          [-1.93, -0.76],
          [-1.91, -0.42],
          [-1.62, -0.09],
          [-0.93, 0.15],
        ],
      });
      this.paint('dig', [-0.94, 0.18], 0.92);
    }
    // A lake behind an unbroken rim, then a dry, meandering spillway.
    const [u, v] = this.lake;
    this.around(this.lake, 2.1, (i) => {
      const a = px(i) - u,
        b = pz(i) - v;
      const r = Math.hypot(a * 0.79, b) + 0.068 * Math.sin(a * 3 + b * 2);
      this.hole[i] = smooth(1.42, 1.08, r);
      this.pond[i] = smooth(1.27, 0.46, r);
    });
    this.stroke({
      mode: 'dig',
      size: 1.23,
      path: [
        [x, z - 2.72],
        [x + 0.29, z - 2.28],
        [x + 0.26, z - 1.63],
        [x, z - 0.87],
        [x, z],
      ],
    });
    this.paint('dig', [x + 0.22, z - 2.06], 0.83);
    const [wx, wz] = this.cfg.wheel;
    this.stroke({
      mode: 'dig',
      path: [
        [wx - 0.86, wz],
        [wx + 0.86, wz],
      ],
    });
    this.place('castle', this.cfg.fort);
  }
  legal(p: Point) {
    return (
      this.coast[cell(...p)] > 0.02 &&
      dist(p, this.cfg.mill) > 1.04 &&
      !(Math.abs(p[0] - this.cfg.patch[0]) < 0.95 && Math.abs(p[1] - this.cfg.patch[1]) < 0.56)
    );
  }
  around(p: Point, r: number, f: (i: number, d: number) => void) {
    const center = cell(...p),
      m = Math.ceil(r / step) + 1;
    for (let j = -m; j <= m; j++)
      for (let k = -m; k <= m; k++) {
        const i = center + j * N + k;
        if (i < 0 || i >= L) continue;
        const d = Math.hypot(px(i) - p[0], pz(i) - p[1]);
        if (d < r) f(i, d);
      }
  }

  place(mode: Mode, p: Point, color = 0, yaw = 0) {
    if (mode === 'spring') {
      const at = this.items.find((o) => o.mode === 'spring' && dist(o.p, p) < 0.68);
      if (at) {
        this.items.splice(this.items.indexOf(at), 1);
        return true;
      }
    }
    if (mode === 'gate') {
      const gate = this.items.find((o) => o.mode === 'gate' && dist(o.p, p) < 0.93);
      if (gate) {
        gate.open = !gate.open;
        return true;
      }
    }
    if (mode === 'flag') {
      const tower = this.items.find(
        (o) => ['tower', 'keep', 'castle', 'flag'].includes(o.mode) && dist(o.p, p) < 0.53,
      );
      if (tower) {
        tower.color = color;
        return true;
      }
    }
    if (
      this.items.some((o) => dist(o.p, p) < ((radii[o.mode] ?? 0.4) + (radii[mode] ?? 0.4)) * 0.9)
    )
      return false;
    this.items.push({ mode, p, color, yaw, open: false });
    return true;
  }
  paint(mode: Mode, p: Point, r = brush(mode), level = 1) {
    if (['dig', 'wall', 'pond', 'raise', 'smooth'].includes(mode))
      this.items = this.items.filter((o) => o.mode !== 'tree' || dist(o.p, p) > r * 0.87);
    if (['dig', 'erase', 'pond', 'smooth', 'raise'].includes(mode))
      this.merlons = this.merlons.filter((o) => dist(o.p, p) > (mode === 'wall' ? 0.085 : r * 0.8));
    if (mode === 'erase')
      this.items = this.items.filter((o) => dist(o.p, p) > Math.max(0.53, radii[o.mode] ?? 0.4));
    this.around(p, r, (i, d) => {
      const s = smooth(r, r * (mode === 'wall' ? 0.32 : mode === 'raise' ? 0 : 0.53), d);
      if (mode === 'wall') {
        this.ridge[i] = Math.max(this.ridge[i], s);
        if (s > 0.36) this.level[i] = level;
      }
      if (mode === 'erase' || mode === 'smooth' || mode === 'raise') {
        this.hole[i] *= 1 - s;
        this.pond[i] *= 1 - s;
      }
      if (mode !== 'wall') {
        this.ridge[i] = Math.min(this.ridge[i], 1 - s);
        this.rise[i] =
          mode === 'raise'
            ? Math.max(this.rise[i], smooth(r, r * 0.44, d) * [0.52, 1.38, 2.78][level])
            : Math.min(this.rise[i], 2.78 * (1 - s));
      }
      if (mode === 'dig' || mode === 'pond') {
        this.hole[i] = Math.max(this.hole[i], s);
        if (mode === 'pond') this.pond[i] = Math.max(this.pond[i], s);
      }
    });
  }
  stroke({ mode, path, size = 1, level = 1, color = 0, yaw = 0 }: Stroke, skipFirst = false) {
    let changed = false;
    path.forEach((p, i) => {
      if (i === 0 && skipFirst) return;
      const stamp = stamps.includes(mode) || mode === 'tree' || mode === 'spring',
        prev = stamp ? p : path[i - 1] || p,
        n = Math.max(1, Math.ceil(dist(p, prev) / 0.085));
      for (let j = 1; j <= n; j++) {
        const q: Point = [
          prev[0] + ((p[0] - prev[0]) * j) / n,
          prev[1] + ((p[1] - prev[1]) * j) / n,
        ];
        if (!this.legal(q)) continue;
        const s = dist(q, this.cfg.spring),
          b = Math.min(...this.cfg.buds.map((a) => dist(a, q)));
        if (stamp) {
          const r = radii[mode] ?? 0.4;
          if (
            s > 0.7 + r &&
            (mode !== 'spring' || dist(q, this.lake) > 1.4) &&
            dist(q, this.cfg.wheel) > r + 0.83 &&
            dist(q, this.cfg.patch) > r + 1.02 &&
            this.cfg.shells.every((a) => dist(a, q) > r + 0.45) &&
            b > r * 0.88 &&
            this.coast[cell(...q)] > r &&
            dist(q, this.cfg.mill) > r + 1 &&
            (mode !== 'tree' || this.hole[cell(...q)] < 0.35)
          )
            changed = this.place(mode, q, color, yaw) || changed;
        } else if (
          mode === 'dig' ||
          mode === 'pond' ||
          (s > 1.08 && (mode === 'erase' || mode === 'smooth' || b > 0.37))
        ) {
          this.paint(mode, q, brush(mode, size), level);
          if (
            mode === 'wall' &&
            level !== 0 &&
            dist(q, this.cfg.wheel) > 0.98 &&
            !this.merlons.some((o) => dist(o.p, q) < 0.315)
          )
            this.merlons.push({ p: q, yaw: Math.atan2(p[0] - prev[0], p[1] - prev[1]) });
          changed = true;
        }
      }
    });
    return changed;
  }
  // Rebuild the actual bed only on edits. Water already present keeps its volume
  // when a dam rises, and can spill over the lowered crest of a weir.
  solve() {
    const w = this.water;
    w.count = 0;
    w.active.fill(0);
    w.heads.clear();
    w.sources = [];
    this.gate.fill(0);
    this.castle.fill(0);
    this.around(this.cfg.spring, 0.61, (i) => {
      this.hole[i] = 1;
      this.ridge[i] = 0;
      this.rise[i] = 0;
      this.pond[i] = 0;
    });
    for (const o of this.items)
      if (['castle', 'tower', 'keep'].includes(o.mode)) {
        const r = radii[o.mode]!;
        this.around(o.p, r, (i, d) => (this.castle[i] = smooth(r, r * 0.8, d)));
      }
    // The timber race has a fixed floor. Only its two ends connect to excavated channels.
    const [wx, wz] = this.cfg.wheel,
      [gx, gz] = this.cfg.patch;
    this.around(this.cfg.wheel, 1.34, (i) => {
      if (Math.abs(px(i) - wx) < 0.83 && Math.abs(pz(i) - wz) < 0.68) {
        this.hole[i] = smooth(0.52, 0.34, Math.abs(pz(i) - wz));
        this.ridge[i] = this.rise[i] = this.pond[i] = 0;
      }
    });
    this.around(this.cfg.patch, 1.24, (i) => {
      if (Math.abs(px(i) - gx) < 0.916 && Math.abs(pz(i) - gz) < 0.51)
        this.hole[i] = this.rise[i] = this.ridge[i] = this.pond[i] = 0;
    });
    const [sx, sz] = this.cfg.spring;
    for (let i = 0; i < L; i++) {
      const x = px(i),
        z = pz(i),
        c = this.coast[i],
        h = this.hole[i],
        base = this.base[i],
        wall = this.ridge[i];
      const upstream = Math.hypot(x - sx, z - sz),
        river =
          this.shelf[i] +
          0.128 -
          0.014 * z +
          0.153 * smooth(1.95, 0.82, upstream) -
          0.19 * this.pond[i];
      let y = base + (Math.min(base, river) - base) * h + this.rise[i];
      if (wall > 0) {
        const crest =
          this.level[i] === 0
            ? Math.max(y + 0.074, this.shelf[i] + 0.314)
            : base + (this.level[i] === 1 ? 0.39 : 0.86);
        y += Math.max(0, crest - y) * wall;
      }
      if (this.castle[i]) y = Math.max(y, base * this.castle[i]);
      w.bed[i] = y;
      if (upstream < 0.45) w.sources.push(i);
      if (Math.hypot(x - this.lake[0], z - this.lake[1]) < 0.26)
        w.heads.set(i, this.shelf[i] + 0.54);
      w.drains[i] = c < (h > 0.24 ? 0.39 : 0.2) ? 1 : 0;
    }
    for (const o of this.items)
      if (o.mode === 'gate') {
        const [x, z] = o.p,
          cs = Math.cos(o.yaw),
          sn = Math.sin(o.yaw);
        this.around(o.p, 0.93, (i) => {
          const u = (px(i) - x) * cs - (pz(i) - z) * sn,
            v = (px(i) - x) * sn + (pz(i) - z) * cs;
          if (Math.abs(u) < 0.86 && Math.abs(v) < 0.21) {
            if (Math.abs(u) < 0.4) {
              this.gate[i] = this.shelf[i] + 0.14;
              w.bed[i] = this.shelf[i] + (o.open ? 0.14 : 0.98);
            } else {
              w.bed[i] = Math.max(this.shelf[i] + 0.98, w.bed[i]);
              this.gate[i] = this.base[i];
            }
          }
        });
      }
    for (const o of this.items)
      if (o.mode === 'spring') {
        const center = cell(...o.p),
          head = w.bed[center] + 0.098;
        this.around(o.p, 0.42, (i, d) => {
          w.bed[i] -= 0.19 * smooth(0.42, 0.2, d);
          if (d < 0.201 && !w.drains[i]) w.heads.set(i, head);
        });
      }
    for (let i = 0; i < L; i++) {
      if (
        this.coast[i] > -0.08 &&
        (w.depth[i] > 0.00001 ||
          w.heads.has(i) ||
          Math.hypot(px(i) - sx, pz(i) - sz) < 0.46 ||
          (this.hole[i] > 0.05 && this.shelf[i] > 4.38))
      ) {
        w.activate(i);
      } else {
        w.depth[i] = 0;
        w.speed[i] = 0;
        w.flux.fill(0, i * 4, i * 4 + 4);
      }
    }
    this.updateAge = 0.2;
  }
  moisture() {
    const { buf, moist, wet } = this;
    for (let i = 0; i < L; i++) buf[i] = wet[i] > 0.028 ? 0 : 100;
    for (let i = N + 1; i < L - N; i++)
      buf[i] = Math.min(
        buf[i],
        buf[i - 1] + 1,
        buf[i - N] + 1,
        buf[i - N - 1] + 1.414,
        buf[i - N + 1] + 1.414,
      );
    this.targetCount = 0;
    for (let i = L - N - 2; i > N; i--) {
      buf[i] = Math.min(
        buf[i],
        buf[i + 1] + 1,
        buf[i + N] + 1,
        buf[i + N + 1] + 1.414,
        buf[i + N - 1] + 1.414,
      );
      moist[i] = smooth(12, 3, buf[i]) * smooth(0.4, 1, this.coast[i]);
      if (moist[i] !== this.growth[i] || this.wetAge[i] || wet[i] > 0.035)
        this.targets[this.targetCount++] = i;
    }
  }
  open(index: number) {
    return this.growth[cell(...this.cfg.buds[index])] > 0.32;
  }
  rebuild(history: Stroke[], snap = true) {
    this.reset();
    for (const a of history) this.stroke(a);
    this.water.clear();
    this.solve();
    // Restore the natural lake before releasing it through any excavated notch.
    this.around(this.lake, 1.96, (i) => {
      if (
        Math.hypot((px(i) - this.lake[0]) * 0.79, pz(i) - this.lake[1]) < 1.34 &&
        this.hole[i] > 0.32
      )
        this.wet[i] = Math.max(0, 4.96 - this.water.bed[i]);
    });
    if (snap) {
      // Restore a settled landscape using the same flux solver as live play.
      for (let k = 0; k < (history.length ? 700 : 370); k++) this.water.step();
      this.moisture();
      this.growth.set(this.moist);
      for (let i = 0; i < L; i++) this.wetAge[i] = this.wet[i] > 0.035 ? 2 : 0;
    }
  }
  tick(dt: number) {
    this.water.advance(dt);
    this.updateAge += dt;
    if (this.updateAge > 0.125) {
      this.moisture();
      this.updateAge = 0;
    }
    for (let k = 0; k < this.targetCount; k++) {
      const i = this.targets[k],
        m = this.moist[i],
        h = this.growth[i];
      this.growth[i] = m < h ? Math.max(m, h - dt * 0.48) : Math.min(m, h + dt * 0.98);
      this.wetAge[i] = this.wet[i] > 0.035 ? Math.min(8, this.wetAge[i] + dt) : 0;
    }
  }
}
