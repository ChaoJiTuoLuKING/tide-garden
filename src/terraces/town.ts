import {
  key,
  keyX,
  keyZ,
  neighbor,
  createRouter,
  rand,
  SIZE_X,
  SIZE_Z,
  inColumnBounds,
  type NavGraph,
} from './navigation';
export type Build = 'house' | 'road' | 'mill' | 'market' | 'grove' | 'remove' | 'view';
export const buildTools: Build[] = ['house', 'road', 'mill', 'market', 'grove', 'remove', 'view'];
export const lot = 2.06,
  riverfront = 26,
  plain = -0.16;
export const entry = key(13, 0, 0);
export const center = (k: number): [number, number] => [
  (keyX(k) - 13) * lot,
  riverfront + keyZ(k) * lot,
];
export function site(x: number, z: number) {
  const i = Math.round(x / lot) + 13,
    j = Math.round((z - riverfront) / lot);
  return inColumnBounds(i, j) ? key(i, 0, j) : -1;
}
export const around = (k: number) =>
  [neighbor(k, 0), neighbor(k, 1), neighbor(k, 2), neighbor(k, 3)].filter((n) => n >= 0);
export type Lot = { type: Exclude<Build, 'view' | 'remove'>; height: number };
export type Plan = [number, Lot][];
const cells = Array.from({ length: SIZE_X * SIZE_Z }, (_, i) =>
  key(i % SIZE_X, 0, Math.floor(i / SIZE_X)),
);
// A planning graph can pay extra to lay a new path over grass. Once built,
// the villagers use the stricter road graph, including dead ends and islands.
function routes(plan: Map<number, Lot>, planning: boolean) {
  const nav: NavGraph = { nodes: [], links: [], linkStart: [], linkOf: [], part: [] };
  const ids = new Map<number, number>(),
    adj: number[][] = [];
  for (const k of cells) {
    const kind = plan.get(k)?.type;
    if (kind !== 'road' && (!planning || kind)) continue;
    ids.set(k, nav.nodes.length);
    adj.push([]);
    nav.nodes.push({ cell: k, cost: kind ? 1 : 4 });
    nav.part.push(0);
  }
  for (const [k, a] of ids) {
    for (const n of around(k)) {
      const b = ids.get(n);
      if (b === undefined || b <= a) continue;
      const i = nav.links.length;
      nav.links.push({ a, b, cost: 0 });
      adj[a].push(i);
      adj[b].push(i);
    }
  }
  for (const links of adj) {
    nav.linkStart.push(nav.linkOf.length);
    nav.linkOf.push(...links);
  }
  nav.linkStart.push(nav.linkOf.length);
  const router = createRouter(nav);
  return (from: number, to: number) =>
    router.find(ids.get(from) ?? -1, ids.get(to) ?? -1)?.nodes.map((i) => nav.nodes[i].cell);
}
export class Town {
  map = new Map<number, Lot>();
  paths = new Map<number, number[]>();
  mills: number[] = [];
  markets: number[] = [];
  homes: number[] = [];
  commutes: number[][] = [];
  capacity = 0;
  constructor() {
    for (let j = 0; j <= 7; j++) this.map.set(key(13, 0, j), { type: 'road', height: 1 });
    for (let i = 9; i <= 17; i++)
      for (const j of [2, 5]) this.map.set(key(i, 0, j), { type: 'road', height: 1 });
    for (const [i, j, h] of [
      [11, 1, 1],
      [12, 1, 2],
      [14, 1, 1],
      [16, 1, 1],
      [10, 3, 2],
      [11, 3, 1],
      [14, 3, 2],
      [15, 3, 1],
      [11, 4, 1],
      [12, 6, 1],
      [16, 6, 2],
    ])
      this.map.set(key(i, 0, j), { type: 'house', height: h });
    this.map.set(key(12, 0, 3), { type: 'market', height: 1 });
    this.map.set(key(14, 0, 0), { type: 'mill', height: 1 });
    for (const [i, j] of [
      [10, 1],
      [9, 4],
      [12, 4],
      [15, 1],
      [16, 3],
      [14, 6],
      [17, 4],
    ])
      this.map.set(key(i, 0, j), { type: 'grove', height: 1 });
    this.resolve();
  }
  snapshot(): Plan {
    return [...this.map].map(([k, s]) => [k, { ...s }]);
  }
  restore(plan: Plan) {
    if (
      !Array.isArray(plan) ||
      plan.some(
        ([k, s]) =>
          !cells.includes(k) ||
          !buildTools.includes(s.type) ||
          !Number.isInteger(s.height) ||
          s.height < 1 ||
          s.height > 3,
      ) ||
      !plan.some(([k, t]) => k === entry && t.type === 'road')
    )
      throw Error('Invalid village layout');
    this.map = new Map(plan);
    this.resolve();
  }
  resolve() {
    const find = routes(this.map, false);
    this.paths.clear();
    this.mills = [];
    this.markets = [];
    this.homes = [];
    this.capacity = 0;
    for (const [k, s] of this.map) {
      if (s.type === 'road' || s.type === 'grove') continue;
      const candidates = around(k)
        .map((n) => find(n, entry))
        .filter((a): a is number[] => !!a)
        .sort((a, b) => a.length - b.length);
      if (!candidates.length) continue;
      this.paths.set(k, candidates[0]);
      if (s.type === 'mill') this.mills.push(k);
      else if (s.type === 'market') this.markets.push(k);
      else {
        this.homes.push(k);
        this.capacity += s.height * 3;
      }
    }
    this.commutes = [];
    const destinations = [...this.markets, ...this.mills];
    for (const [i, k] of this.homes.entries()) {
      const road = this.paths.get(k)!;
      const dest = destinations[i % destinations.length];
      const stop = this.paths.get(dest)?.[0];
      const toWork = stop !== undefined ? find(road[0], stop) : null;
      this.commutes.push(toWork && toWork.length > 1 ? toWork : road);
    }
  }
  population(grain: number) {
    const rooms = this.homes.length;
    return Math.min(
      this.capacity,
      rooms +
        (this.mills.length ? rooms : 0) +
        (this.markets.length ? Math.floor(grain / 3) * 2 : 0),
    );
  }
  edit(k: number, mode: Build) {
    if (k === entry || k < 0 || mode === 'view') return false;
    const current = this.map.get(k);
    if (mode === 'remove') return this.map.delete(k);
    if (current) {
      if (current.type !== 'house' || mode !== 'house' || current.height >= 3) return false;
      this.map.set(k, { type: 'house', height: current.height + 1 });
      return true;
    }
    this.map.set(k, { type: mode, height: 1 });
    if (mode === 'grove' || mode === 'road') return true;
    // The new lot is occupied, so the planning route starts at its doorstep.
    const door = routes(this.map, true);
    const path = around(k)
      .map((n) => door(n, entry))
      .filter((a): a is number[] => !!a)
      .sort((a, b) => a.length - b.length)[0];
    if (path) for (const n of path) this.map.set(n, { type: 'road', height: 1 });
    return true;
  }
  grow() {
    let added = 0;
    for (let j = 0; j < 10; j++) {
      const kind: Build =
        !this.mills.length && j === 0
          ? 'mill'
          : !this.markets.length && j === 1
            ? 'market'
            : j === 8
              ? 'grove'
              : 'house';
      const candidates = cells.filter((k) => !this.map.has(k));
      const score = (k: number) =>
        Math.hypot(keyX(k) - 13, keyZ(k) - 3) +
        rand(390, k, this.map.size) * 3 -
        (around(k).some((n) => this.map.get(n)?.type === 'road') ? 2 : 0);
      candidates.sort((a, b) => score(a) - score(b));
      if (candidates.length && this.edit(candidates[0], kind)) added++;
    }
    this.resolve();
    return added;
  }
}
