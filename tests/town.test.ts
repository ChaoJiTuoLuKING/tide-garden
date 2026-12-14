import { it, expect } from 'vitest';
import { Town, entry, site, center, around } from '../src/terraces/town';
import { key } from '../src/terraces/navigation';
it('lays walkable roads, stacks to three floors and restores the previous town', () => {
  const v = new Town(),
    s = v.snapshot(),
    k = key(2, 0, 9);
  expect(site(...center(k))).toBe(k);
  for (let i = 0; i < 3; i++) expect(v.edit(k, 'house')).toBe(true);
  expect(v.edit(k, 'house')).toBe(false);
  v.resolve();
  const path = v.paths.get(k)!;
  expect(path.at(-1)).toBe(entry);
  for (let i = 1; i < path.length; i++) expect(around(path[i - 1])).toContain(path[i]);
  v.restore(s);
  expect(v.map.has(k)).toBe(false);
});
it('disconnecting the bridge path stops service, and repair restores it', () => {
  const v = new Town();
  const k = key(13, 0, 1),
    before = v.population(0);
  expect(before).toBeGreaterThan(0);
  expect(v.population(3)).toBe(before + 2);
  expect(v.edit(k, 'remove')).toBe(true);
  v.resolve();
  expect(v.population(0)).toBe(0);
  expect(v.edit(k, 'road')).toBe(true);
  v.resolve();
  expect(v.population(0)).toBe(before);
  expect(v.edit(entry, 'remove')).toBe(false);
});
it('grows a village without replacing occupied lots or exceeding capacity', () => {
  const v = new Town(),
    n = v.population(0),
    s = v.snapshot();
  expect(v.grow()).toBe(10);
  expect(v.population(0)).toBeGreaterThan(n);
  expect(v.population(1000)).toBeLessThanOrEqual(v.capacity);
  expect(s.every(([k, t]) => v.map.get(k)?.type === t.type)).toBe(true);
});
