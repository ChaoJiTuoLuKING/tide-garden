import { expect, it } from 'vitest';
import { Land, cell } from '../src/features/land';
import { islands, type Stroke } from '../src/config/scene';
for (const [id, cfg] of islands.entries()) {
  it(cfg.name + ' | three paths, disconnection, recovery and replay', () => {
    const l = new Land(id);
    const history: Stroke[] = cfg.buds.map((p) => ({ mode: 'dig', path: [cfg.spring, p] }));
    l.rebuild([]);
    expect(cfg.buds.map((_, i) => l.open(i))).toEqual([false, false, false]);
    history.forEach((s) => l.stroke(s));
    l.solve();
    expect(l.wet[cell(...cfg.buds[0])]).toBe(0);
    for (let i = 0; i < 240; i++) l.tick(1 / 60);
    expect(cfg.buds.map((_, i) => l.open(i))).toEqual([true, true, true]);
    const copy = new Land(id);
    copy.rebuild(history);
    expect(cfg.buds.map((_, i) => copy.open(i))).toEqual([true, true, true]);
    expect(copy.water.bed).toEqual(l.water.bed);
    l.rebuild([]);
    expect(cfg.buds.map((_, i) => l.open(i))).toEqual([false, false, false]);
  });
}
it('an isolated trench stays dry, opens to the supply, can be dammed and detoured', () => {
  const l = new Land(0);
  const cut: Stroke = {
    mode: 'dig',
    path: [
      [0, -1.5],
      [2, -1.5],
    ],
  };
  const join: Stroke = { mode: 'dig', path: [l.cfg.spring, [0, -1.5]] };
  const dike: Stroke = {
    mode: 'wall',
    path: [
      [-0.58, -2.4],
      [-0.58, -0.62],
    ],
  };
  const detour: Stroke = {
    mode: 'dig',
    path: [
      [-1.6, -1.5],
      [-1.35, 0.1],
      [0.18, 0.1],
      [0.18, -1.5],
    ],
  };
  const end = cell(2, -1.5);
  l.rebuild([cut]);
  expect(l.wet[end]).toBe(0);
  l.rebuild([cut, join]);
  expect(l.wet[end]).toBeGreaterThan(0.024);
  l.rebuild([cut, join, dike]);
  expect(l.wet[end]).toBe(0);
  l.rebuild([cut, join, dike, detour]);
  expect(l.wet[end]).toBeGreaterThan(0.024);
  l.rebuild([cut, join, dike, join]);
  expect(l.wet[end]).toBeGreaterThan(0.024);
  l.rebuild([cut, join, { mode: 'castle', path: [[-0.15, -1.5]] }]);
  expect(l.wet[end]).toBe(0);
});
it('rebuilding incremental strokes preserves placements and terrain', () => {
  const l = new Land(1),
    copy = new Land(1);
  const strokes: Stroke[] = [
    {
      mode: 'tree',
      path: [
        [-2, 0],
        [1, 1],
        [2, 2],
      ],
    },
    {
      mode: 'dig',
      path: [
        [1, 1],
        [2.2, 0],
        [2, -2],
      ],
    },
    {
      mode: 'wall',
      path: [
        [1, 0],
        [3, 0],
      ],
    },
    {
      mode: 'erase',
      path: [
        [2, 0.1],
        [2, 1],
        [1, 2],
      ],
    },
  ];
  for (const { mode, path } of strokes)
    for (let i = 0; i < path.length; i++)
      l.stroke({ mode, path: path.slice(Math.max(0, i - 1), i + 1) }, i > 0);
  l.solve();
  copy.rebuild(strokes);
  expect(l.items).toEqual(copy.items);
  expect(l.merlons).toEqual(copy.merlons);
  expect(l.hole).toEqual(copy.hole);
  expect(l.ridge).toEqual(copy.ridge);
});
