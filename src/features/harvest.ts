import { cell, type Land } from './land';
import { farmMoisture } from './discovery';
import { type Point, smooth } from '../config/scene';
import type { Batch } from './sculpture/createSculpture';

const { sin, cos } = Math;
type Crop = { p: Point; apple: boolean; age: number; delay: number };
export function harvest(land: Land, heights: Float32Array, b: Batch, mark: (i: number) => void) {
  const a = b.add,
    field: Crop = { p: land.cfg.patch, apple: false, age: 0, delay: 0 };
  const orchard = new Map<Point, Crop>();
  function reset() {
    orchard.clear();
    field.age = field.delay = 0;
  }
  function grow(c: Crop, dt: number, wet: number) {
    c.delay = Math.max(0, c.delay - dt);
    c.age = Math.min(1, Math.max(0, c.age + dt * (c.delay ? 0 : wet > 0.28 ? 0.6 : -0.15)));
    if (c.age >= 1) mark(c.apple ? 4 : 2);
    return smooth(0, 1, c.age);
  }
  function animate(dt: number, t: number) {
    const [x, z] = field.p,
      y = heights[cell(x, z)],
      g = grow(field, dt, farmMoisture(land));
    // The scarecrow wears a straw sunhat and a red kerchief.
    const h = y + 1,
      u = x - 0.16,
      v = z - 0.36;
    a('tube', u, y + 0.42, v, 0.046, 0.94, 0.046, 0x8c5637);
    a('box', u, y + 0.72, v, 1.02, 0.067, 0.067, 0x914f2f, 0, 0, 0.08);
    a('taper', u, y + 0.6, v, 0.19, 0.4, 0.19, 0x308c98);
    a('tube', u, y + 0.72, v, 0.095, 0.79, 0.095, 0x409da9, 0, 0, 1.65);
    a('ball', u, h, v, 0.23, 0.22, 0.21, 0xffdb88);
    for (const s of [-1, 1]) {
      a('ball', u + s * 0.081, h, v + 0.195, 0.022, 0.033, 0.017, 0x472e28);
      for (let j = -1; j < 2; j++)
        a(
          'box',
          u + s * 0.477,
          y + 0.72 + s * 0.04 + 0.035 * j,
          v,
          0.16,
          0.034,
          0.05,
          0xfdbc45,
          0,
          0,
          j * 0.26 * s,
        );
    }
    a('cone', u, h - 0.042, v + 0.226, 0.042, 0.124, 0.043, 0xfe6f23, Math.PI / 2);
    a('tube', u, h + 0.149, v, 0.352, 0.054, 0.352, 0xf2b14c);
    a('taper', u, h + 0.232, v, 0.222, 0.18, 0.222, 0xffc259);
    a('tube', u, h + 0.197, v, 0.222, 0.062, 0.222, 0xd83d37);
    a('ball', u, h - 0.178, v, 0.198, 0.077, 0.175, 0xf34d33);
    a(
      'box',
      u + 0.31,
      h - 0.193,
      v + 0.095,
      0.4,
      0.104,
      0.069,
      0xff5a31,
      0,
      0.21,
      0.15 + 0.15 * sin(t * 3),
    );
    for (let j = -1; j <= 1; j++) {
      const X = x + j * 0.59,
        Z = z + 0.12 - (j ? 0.09 : 0),
        s = g * (0.89 + 0.1 * cos(j * 2));
      a('ball', X, y + 0.003, z, 0.346, 0.084, 0.49, 0xb07442);
      for (let k = 0; k < 6; k++) {
        const r = k * 1.047 + j;
        a(
          'ball',
          X + 0.238 * sin(r),
          y + 0.109,
          Z + 0.238 * cos(r),
          0.103,
          0.043,
          0.177,
          k % 2 ? 0x629b38 : 0x9ec63f,
          -0.42,
          r,
        );
      }
      if (s > 0.01) {
        const Y = y + 0.088 + s * 0.23;
        for (let k = 0; k < 9; k++)
          a(
            'ball',
            X + sin(k * 0.698) * s * 0.159,
            Y,
            Z + cos(k * 0.698) * s * 0.159,
            s * 0.132,
            s * 0.238,
            s * 0.149,
            k % 2 ? 0xff850c : 0xff9e1b,
          );
        a('taper', X, Y + 0.238 * s, Z, 0.041 * s, 0.152 * s, 0.041 * s, 0x62823e, 0, 0, 0.23);
        a(
          'ball',
          X - 0.083 * s,
          Y + 0.28 * s,
          Z,
          0.11 * s,
          0.033 * s,
          0.074 * s,
          0x82b52c,
          0,
          0,
          -0.24,
        );
      }
    }
    const live = new Set<Point>();
    for (const { p, mode } of land.items) {
      if (mode !== 'tree') continue;
      live.add(p);
      if (!orchard.has(p)) orchard.set(p, { p, apple: true, age: 0, delay: 0 });
      const i = cell(...p),
        s = grow(orchard.get(p)!, dt, land.wet[i] > 0.02 ? 0 : land.growth[i]);
      if (s < 0.01) continue;
      for (let j = 0; j < 6; j++) {
        const angle = j * 1.047 + 0.16,
          X = p[0] + sin(angle) * 0.637,
          Y = heights[i] + 1.18 + 0.25 * cos(j * 2.65),
          Z = p[1] + cos(angle) * 0.637;
        a(
          'ball',
          X - sin(angle) * 0.166,
          Y + 0.06,
          Z - cos(angle) * 0.166,
          0.207,
          0.161,
          0.207,
          land.cfg.trees[j % land.cfg.trees.length],
        );
        a('ball', X, Y, Z, 0.133 * s, 0.127 * s, 0.133 * s, 0xf93826);
        a(
          'chip',
          X - 0.054 * s,
          Y + 0.063 * s,
          Z + 0.08 * s,
          0.032 * s,
          0.033 * s,
          0.032 * s,
          0xffdf9d,
        );
        a(
          'ball',
          X + 0.04 * s,
          Y + 0.14 * s,
          Z,
          0.09 * s,
          0.03 * s,
          0.06 * s,
          0x81bd37,
          0,
          angle,
          0.53,
        );
      }
    }
    for (const p of orchard.keys()) if (!live.has(p)) orchard.delete(p);
  }
  function target(hit: (p: Point, y: number, r: number) => boolean) {
    return [field, ...orchard.values()].find(
      (c) => c.age >= 1 && hit(c.p, heights[cell(...c.p)] + (c.apple ? 1.22 : 0.36), 0.82),
    );
  }
  function pick(c: Crop) {
    c.age = 0;
    c.delay = 2.8;
  }
  return { animate, reset, target, pick };
}
