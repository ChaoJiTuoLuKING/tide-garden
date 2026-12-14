import { it, expect } from 'vitest';
import { Land, cell } from '../src/features/land';
import { Passage, current, farmMoisture } from '../src/features/discovery';
import { islands, type Stroke } from '../src/config/scene';
import { harvest } from '../src/features/harvest';
import type { Batch } from '../src/features/sculpture/createSculpture';
for (const [id, cfg] of islands.entries()) {
  it(cfg.name + ' | paddles and boats need real flow and a continuous route', () => {
    const l = new Land(id),
      p = new Passage(l),
      [x, z] = cfg.wheel;
    const route: Stroke = {
      mode: 'dig',
      path: [cfg.spring, [0, 0.12], [x, z], [10.8 * Math.sign(x), z]],
    };
    l.rebuild([]);
    expect(current(l)).toBe(0);
    expect(p.path(cfg.spring)).toHaveLength(0);
    l.rebuild([route]);
    expect(current(l) * Math.sign(x)).toBeGreaterThan(0.001);
    const cells = p.path(cfg.spring);
    expect(cells[0]).toBe(cell(...cfg.spring));
    expect(l.water.drains[cells.at(-1)!]).toBe(1);
    expect(cells.slice(0, -1).every((i) => l.wet[i] > 0.004)).toBe(true);
    const mid = x * 0.52;
    l.rebuild([
      route,
      {
        mode: 'wall',
        path: [
          [mid, -1.4],
          [mid, 1.8],
        ],
      },
    ]);
    expect(p.path(cfg.spring)).toHaveLength(0);
    expect(current(l)).toBe(0);
  });
  it(cfg.name + ' | the gardens and shells are dry until watered', () => {
    const l = new Land(id);
    l.rebuild([]);
    expect(farmMoisture(l)).toBe(0);
    for (const q of cfg.shells) expect(l.growth[cell(...q)]).toBe(0);
    l.rebuild(
      [cfg.patch, ...cfg.shells].map((q) => ({ mode: 'dig', path: [cfg.spring, [0, 0], q] })),
    );
    expect(farmMoisture(l)).toBeGreaterThan(0.5);
    for (const q of cfg.shells) expect(l.growth[cell(...q)]).toBeGreaterThan(0.5);
  });
}
it('ripe crops are clickable, disappear after picking, and only regrow with water', () => {
  const l = new Land(0),
    marks = new Set<number>();
  l.rebuild([{ mode: 'dig', path: [l.cfg.spring, l.cfg.patch] }]);
  const farm = harvest(l, l.base, { add: () => {} } as unknown as Batch, (i) => marks.add(i));
  const ripe = () => farm.target(() => true);
  expect(ripe()).toBeUndefined();
  for (let i = 0; i < 125; i++) farm.animate(1 / 60, i);
  expect(marks.has(2)).toBe(true);
  farm.pick(ripe()!);
  expect(ripe()).toBeUndefined();
  for (let i = 0; i < 300; i++) farm.animate(1 / 60, i);
  farm.pick(ripe()!);
  l.rebuild([]);
  for (let i = 0; i < 300; i++) farm.animate(1 / 60, i);
  expect(ripe()).toBeUndefined();
});
