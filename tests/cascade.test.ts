import { summitSpray } from '../src/features/discovery';
import { expect, it } from 'vitest';
import { Land, cell, px, pz } from '../src/features/land';
import type { Point, Stroke } from '../src/config/scene';
function run(l: Land, n: number) {
  for (let k = 0; k < n; k++) l.water.step();
}
it.each([0, 1, 2])('island %i stores the summit lake until cut, then feeds both steps', (id) => {
  const l = new Land(id),
    [x, z] = l.cfg.spring,
    lake = cell(...l.lake),
    pool = cell(x, z),
    landing = cell(x, z - 2);
  l.rebuild([]);
  expect(l.coast.filter((_, i) => l.legal([px(i), pz(i)])).length).toBeGreaterThan(28000);
  run(l, 900);
  expect(l.wet[lake]).toBeGreaterThan(0.43);
  expect(l.wet[landing]).toBe(0);
  expect(l.water.bed[lake] - l.water.bed[landing]).toBeGreaterThan(1.8);
  expect(l.water.bed[landing] - l.water.bed[pool]).toBeGreaterThan(1.6);
  l.stroke({ mode: 'dig', path: [l.lake, [x, z - 2.5]] });
  l.solve();
  run(l, 220);
  expect(l.wet[landing]).toBeGreaterThan(0.04);
  expect(l.water.speed[pool]).toBeGreaterThan(0.02);
  run(l, 1200);
  expect(l.wet[landing]).toBeGreaterThan(0.04);
  expect(l.wet[pool] + l.water.bed[pool]).toBeLessThan(0.64);
  expect(l.cfg.buds.every((p) => l.wet[cell(...p)] === 0)).toBe(true);
});
it('a closed crest interrupts the new fall and digging reopens it', () => {
  const l = new Land(0),
    [x, z] = l.cfg.spring;
  const notch: Stroke = { mode: 'dig', path: [l.lake, [x, z - 2.46]] };
  const dam: Stroke = {
    mode: 'wall',
    level: 2,
    path: [
      [x - 0.86, z - 3.61],
      [x + 0.86, z - 3.61],
    ],
  };
  l.rebuild([notch, dam]);
  const lip = cell(x, z - 3.61),
    landing = cell(x, z - 2);
  expect(l.wet[lip]).toBe(0);
  expect(l.wet[landing]).toBe(0);
  l.stroke(notch);
  l.solve();
  run(l, 220);
  expect(l.wet[landing]).toBeGreaterThan(0.04);
  l.rebuild([]);
  expect(l.wet[landing]).toBe(0);
});
it('a spring on a raised peak flows downhill, toggles off and restores from history', () => {
  const l = new Land(0),
    p: Point = [0.5, 4],
    k = cell(...p);
  const hill: Stroke = { mode: 'raise', level: 2, path: [p] },
    source: Stroke = { mode: 'spring', path: [p] };
  l.rebuild([hill]);
  const top = l.water.bed[k];
  expect(top).toBeGreaterThan(3);
  expect(l.wet[k]).toBe(0);
  l.rebuild([hill, source]);
  expect(l.wet[k]).toBeGreaterThan(0.1);
  expect(l.items.some((o) => o.mode === 'spring')).toBe(true);
  expect(
    l.wet.some(
      (v, i) =>
        v > 0.001 && Math.hypot(px(i) - p[0], pz(i) - p[1]) < 1.4 && l.water.bed[i] < top - 1,
    ),
  ).toBe(true);
  l.stroke(source);
  l.solve();
  expect(l.water.heads.has(k)).toBe(false);
  expect(l.water.bed[k]).toBe(top);
  l.rebuild([hill, source, source]);
  expect(l.wet[k]).toBe(0);
});

it.each([0, 1, 2])('the rainbow follows summit flow without flowers on island %i', (id) => {
  const l = new Land(id),
    spray = summitSpray(l),
    [x, z] = l.cfg.spring;
  const cut: Stroke = { mode: 'dig', path: [l.lake, [x, z - 2.45]] };
  l.rebuild([]);
  expect(spray()).toBeUndefined();
  l.growth.fill(1);
  expect(spray()).toBeUndefined();
  l.growth.fill(0);
  l.stroke(cut);
  l.solve();
  run(l, 170);
  expect(spray()).toBeDefined();
  run(l, 900);
  expect(spray()).toBeDefined();
  l.stroke({
    mode: 'wall',
    level: 2,
    path: [
      [x - 1, z - 3.65],
      [x + 1, z - 3.65],
    ],
  });
  l.solve();
  run(l, 155);
  expect(spray()).toBeUndefined();
  l.stroke(cut);
  l.solve();
  run(l, 200);
  expect(spray()).toBeDefined();
  l.rebuild([]);
  expect(spray()).toBeUndefined();
});
it('a spring on the lower step cannot unlock the summit rainbow', () => {
  const l = new Land(0),
    spray = summitSpray(l);
  l.rebuild([{ mode: 'spring', path: [[-2.18, -3.94]] }]);
  expect(l.water.heads.has(cell(-2.18, -3.94))).toBe(true);
  expect(spray()).toBeUndefined();
});
