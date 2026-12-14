import { expect, it } from 'vitest';
import { Land, cell } from '../src/features/land';
import { type Stroke } from '../src/config/scene';
const river: Stroke = {
  mode: 'dig',
  path: [
    [2.35, -1.92],
    [1, 0.3],
    [1, 4.93],
  ],
};
const dam: Stroke = {
  mode: 'wall',
  path: [
    [0, 1],
    [2, 1],
  ],
};
const gate: Stroke = { mode: 'gate', path: [[1, 1]] };
function advance(l: Land, n: number) {
  for (let k = 0; k < n; k++) l.tick(1 / 60);
}
it('an outlet drains, a high dam backs up water, a low weir spills', () => {
  const l = new Land(1);
  l.rebuild([river]);
  const up = cell(1, 0.63),
    crest = cell(1, 1),
    out = cell(1, 1.59),
    h0 = l.wet[up];
  expect(l.wet[out]).toBeGreaterThan(0.015);
  l.rebuild([river, dam]);
  expect(l.wet[up]).toBeGreaterThan(h0 + 0.065);
  expect(l.wet[out]).toBe(0);
  l.rebuild([river, { ...dam, level: 0 }]);
  expect(l.wet[crest]).toBeGreaterThan(0.005);
  expect(l.wet[out]).toBeGreaterThan(0.02);
});
it('a gate releases impounded water and closes again', () => {
  const l = new Land(1);
  l.rebuild([river, gate]);
  const out = cell(1, 1.61),
    up = cell(1, 0.6),
    h = l.wet[up];
  expect(l.wet[out]).toBe(0);
  l.stroke(gate);
  l.solve();
  advance(l, 60);
  expect(l.wet[out]).toBeGreaterThan(0.02);
  expect(l.wet[up]).toBeLessThan(h - 0.015);
  l.stroke(gate);
  l.solve();
  advance(l, 220);
  expect(l.wet[out]).toBeLessThan(0.01);
  expect(l.items.filter((o) => o.mode === 'gate')).toHaveLength(1);
});
it('an isolated pond fills progressively and a raised hill can be leveled', () => {
  const l = new Land(1);
  l.rebuild([{ mode: 'pond', path: [[0, 1]] }]);
  const center = cell(0, 1);
  expect(l.wet[center]).toBe(0);
  l.stroke({ mode: 'dig', path: [l.cfg.spring, [0, 1]] });
  l.solve();
  advance(l, 30);
  const initial = l.wet[center];
  advance(l, 130);
  expect(l.wet[center]).toBeGreaterThan(initial + 0.05);
  expect(l.wetAge[center]).toBeGreaterThan(1.2);
  l.stroke({ mode: 'raise', path: [[0, 1]], level: 2 });
  l.solve();
  expect(l.water.bed[center]).toBeGreaterThan(l.base[center] + 1);
  l.stroke({ mode: 'smooth', path: [[0, 1]] });
  l.solve();
  expect(l.water.bed[center]).toBeCloseTo(l.base[center]);
});
it('an open bridge allows water through, unlike tower foundations', () => {
  const l = new Land(1),
    tower: Stroke = { mode: 'keep', path: [[1, 1]] };
  l.rebuild([river, { mode: 'bridge', path: [[1, 1]] }]);
  expect(l.wet[cell(1, 1)]).toBeGreaterThan(0.01);
  l.rebuild([river, tower, { mode: 'flag', color: 3, path: [[1, 1]] }]);
  expect(l.wet[cell(1, 1)]).toBe(0);
  expect(l.items.find((o) => o.mode === 'keep')?.color).toBe(3);
});
