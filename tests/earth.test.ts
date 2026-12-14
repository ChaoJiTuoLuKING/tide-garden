import { it, expect } from 'vitest';
import { Earth, encode, decode, type Brush } from '../src/terraces/earth';
import { Valley, line } from '../src/terraces/basin';
const dig: Brush = { mode: 'dig', size: 1, level: 1, yaw: 0, color: 0 };
it('cuts multiple separate channels along a stroke, with restored depth and geometry on undo', () => {
  const e = new Earth(new Valley()),
    before = e.snapshot();
  for (const x of [3, 8]) e.paint(dig, [x, -25], [x, 25]);
  for (let r = 0; r < 16; r++) {
    for (const x of [3, 8]) {
      const t = e.v.rows[r].find((p) => p.left < x && p.right > x)!;
      expect(e.lip[e.index(t.id, x, 1)]).toBeLessThan(0);
    }
    const m = e.v.rows[r].find((p) => p.left < 5 && p.right > 5)!;
    expect(e.lip[e.index(m.id, 5, 1)]).toBeGreaterThan(0);
  }
  e.restore(before);
  expect(e.bed.some((n) => n !== 0)).toBe(false);
  expect(e.lip.some((n) => n < 0)).toBe(false);
});
it('responds to the brush radius and lets a transverse dike interrupt the flow', () => {
  const e = new Earth(new Valley()),
    row = 7,
    x = 5,
    z = line(row + 1, x);
  const p = e.v.rows[row].find((p) => p.left < x && p.right > x)!;
  const k = e.index(p.id, x, 1);
  e.paint({ ...dig, size: 0.72 }, [x, z - 1], [x, z + 1]);
  const small = e.lip.filter((h) => h < 0).length;
  e.paint({ ...dig, size: 1.45 }, [x, z - 1], [x, z + 1]);
  expect(e.lip.filter((h) => h < 0).length).toBeGreaterThan(small);
  e.advance(0.18);
  expect(e.falls[k]).toBeGreaterThan(0);
  e.paint({ ...dig, mode: 'wall', level: 2 }, [x - 1, z], [x + 1, z]);
  e.advance(1.6);
  expect(e.falls[k]).toBeLessThan(0.0002);
  e.paint(dig, [x, z - 1], [x, z + 1]);
  e.advance(0.25);
  expect(e.falls[k]).toBeGreaterThan(0);
});
it('conserves water including seepage, rain, runoff and feeder, even when sculpting', () => {
  const e = new Earth(new Valley()),
    initial = e.volume();
  e.paint(dig, [-11, -25], [1.2, 24]);
  e.paint({ ...dig, mode: 'pond' }, [6, -2], [6, 1]);
  e.advance(1, true);
  e.paint({ ...dig, mode: 'raise', level: 2 }, [-4, -1], [2, -5]);
  e.advance(1.5);
  expect(e.runoff).toBeGreaterThan(0);
  expect(e.water.every((x) => x >= 0)).toBe(true);
  expect(e.volume()).toBeCloseTo(initial + e.input - e.loss - e.runoff, 3);
});
it('does not create water from dry ground or send flow up a dry cliff', () => {
  const e = new Earth(new Valley());
  e.water.fill(0);
  e.paint(dig, [0, -27], [0, 28]);
  e.paint({ ...dig, mode: 'pond' }, [0, 2], [0, 2]);
  e.advance(0.25, false, false);
  expect(e.volume()).toBe(0);
  const p = e.v.rows[8][1],
    t = e.tiles[p.id];
  e.water.fill(0.23, t.start, t.end);
  e.advance(0.35, false, false);
  expect(e.water.subarray(0, e.tiles[e.v.rows[8][0].id].start).every((x) => x === 0)).toBe(true);
});
it('places, opens, saves and erases a working sluice', () => {
  const e = new Earth(new Valley()),
    o = { ...dig, mode: 'gate' as const },
    p = e.v.rows[4][1];
  const x = (p.left + p.right) / 2,
    z = (line(p.row, x) + line(p.row + 1, x)) / 2,
    k = e.cell(p.id, x, z);
  e.place(o, p.id, x, z);
  expect(e.bed[k]).toBeGreaterThan(0.4);
  e.place(o, p.id, x, z);
  expect(e.bed[k]).toBeLessThan(0);
  const saved = encode(e.snapshot());
  e.paint({ ...dig, mode: 'erase' }, [x, z], [x, z]);
  expect(e.items).toHaveLength(0);
  expect(e.bed[k]).toBe(0);
  e.restore(decode(saved));
  expect(e.items[0].open).toBe(true);
  expect(e.bed[k]).toBeLessThan(0);
});
