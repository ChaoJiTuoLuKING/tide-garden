import { expect, it } from 'vitest';
import { Valley, STEPS, altitude, line, SPILL, SILL } from '../src/terraces/basin';
it('builds nonoverlapping flat basins with working gravity paths', () => {
  const v = new Valley();
  expect(v.fields.length).toBe(64);
  let narrow = 9;
  for (let i = 0; i < STEPS; i++) {
    for (let x = -29; x <= 29; x += 0.03) narrow = Math.min(narrow, line(i + 1, x) - line(i, x));
    if (i) expect(altitude(i - 1) - altitude(i)).toBeGreaterThan(0.32);
  }
  expect(narrow).toBeGreaterThan(0.56);
  for (const p of v.fields) {
    expect(p.area).toBeGreaterThan(0);
    expect(p.outlets.length).toBeGreaterThan(0);
    if (p.row) expect(p.inlets.length).toBeGreaterThan(0);
  }
});

import { track, trackAt, nearestOnTrack, sweep } from '../src/terraces/littlecity';
function dry() {
  const v = new Valley();
  for (const p of v.fields) {
    p.depth = 0;
    p.rice = 0;
  }
  for (const e of v.ports) e.open = false;
  return v;
}
it('accounts for every litre through changing rain, inlets, seepage and runoff', () => {
  const v = new Valley();
  for (const p of v.fields) for (const o of p.outlets) o.open = true;
  let runoff = 0,
    expected = v.volume(),
    deepest = 0;
  for (let i = 0; i < 2400; i++) {
    const f = v.advance(0.05, i < 1300);
    expected += f.input - f.loss - f.runoff;
    runoff += f.runoff;
    for (const p of v.fields) deepest = Math.max(deepest, p.depth);
  }
  expect(v.volume()).toBeCloseTo(expected, 7);
  expect(deepest).toBeLessThan(0.3);
  expect(runoff).toBeGreaterThan(0);
  expect(v.fields.every((p) => p.depth >= 0)).toBe(true);
});
it('retains water below the lip, spills above it and stops on repair', () => {
  const v = dry(),
    p = v.rows[5][0],
    e = p.outlets[0],
    q = v.fields[e.below];
  p.depth = SPILL;
  v.advance(0.05, false, false);
  expect(q.depth).toBe(0);
  p.depth += 0.025;
  v.advance(0.05, false, false);
  expect(q.depth).toBeGreaterThan(0);
  p.depth = 0.12;
  v.cut(p, e.x);
  v.advance(0.05, false, false);
  expect(e.flow).toBeGreaterThan(0);
  v.mend(p, e.x);
  v.advance(0.05, false, false);
  expect(e.flow).toBe(0);
  p.depth = SILL;
  v.cut(p, e.x);
  v.advance(0.05, false, false);
  expect(e.flow).toBe(0);
});
it('opening a route does not teleport water, even on the longest path', () => {
  const v = dry(),
    last = v.rows[15][1];
  const path = v.feed(last, last.left + 1);
  expect(path).toHaveLength(15);
  expect(v.volume()).toBe(0);
  for (const e of path) expect(v.fields[e.above].y).toBeGreaterThan(v.fields[e.below].y + 0.3);
  for (let i = 0; i < 25; i++) v.advance(0.05);
  expect(v.fields[path[14].below].depth).toBeGreaterThan(0);
  expect(last.depth).toBe(0);
  for (let i = 0; i < 3600; i++) v.advance(0.05);
  expect(last.depth).toBeGreaterThan(0);
});
it('responds to field area for equal-volume discharge and rain depth for rainfall', () => {
  const v = dry(),
    [a, b] = [...v.rows[15]].sort((a, b) => a.area - b.area);
  v.advance(0.05, true, false);
  expect(a.depth).toBeCloseTo(b.depth, 9);
  for (const p of [a, b]) {
    p.depth = 0.14;
    p.outlets[0].open = true;
  }
  v.advance(0.05, false, false);
  expect(a.outlets[0].flow).toBeCloseTo(b.outlets[0].flow, 9);
  expect(a.depth).toBeLessThan(b.depth);
});
it('restores independent snapshots and keeps trees away from cuts', () => {
  const v = new Valley(),
    p = v.fields[31],
    o = p.outlets[0];
  const x = o.x - o.lo > 1 ? o.lo : o.hi;
  p.trees.push(x);
  v.cut(p, x);
  expect(Math.abs(o.x - x)).toBeGreaterThan(0.49);
  v.harvest = 6;
  const s = v.state();
  p.trees.push(0);
  o.open = false;
  v.harvest = 0;
  v.advance(0.05);
  v.restore(s);
  expect(v.state()).toEqual(s);
});
it('uses distance along the curved track and sweeps rows without regrowing cut rice', () => {
  const t = track([
    [0, 0, 0],
    [0, 3, 4],
    [0, 3, 4],
    [3, 3, 4],
  ]);
  const out = { x: 0, y: 0, z: 0, dx: 0, dz: 0, node: 0 };
  expect(t.length).toBe(8);
  expect(nearestOnTrack(t, 0, 4)).toBe(5);
  expect(trackAt(t, 2.5, out).y).toBe(1.5);
  expect(trackAt(t, 6, out).x).toBe(1);
  expect(trackAt(t, 100, out).x).toBe(3);
  expect(sweep(4, 0, 10, 10, 5, true).edge).toBe(0.5);
  expect(sweep(10, 0, 10, 10, 5, true).edge).toBe(1);
});
it('keeps in-progress harvest samples when reloading, without changing the undo snapshot', () => {
  const v = new Valley(),
    p = v.fields.find((f) => f.rice === 1)!;
  v.job = [p.id, 3.27];
  const saved = v.state();
  v.job[1] = 9;
  const clone = new Valley();
  clone.restore(JSON.parse(JSON.stringify(saved)));
  expect(clone.job).toEqual([p.id, 3.27]);
});
it('has a drainage route on each field even after sustained rain with closed gates', () => {
  const v = dry();
  for (let i = 0; i < 4500; i++) v.advance(0.05, true, true);
  for (const p of v.fields) {
    expect(p.depth).toBeGreaterThan(SPILL);
    expect(p.depth).toBeLessThan(0.307);
    expect(p.outlets.some((o) => o.flow > 0)).toBe(true);
  }
});
