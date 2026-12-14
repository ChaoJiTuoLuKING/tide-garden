// Adapted from yaoderek/littlecity. MIT, Copyright (c) 2026 Derek Yao and contributors.
// License in public/littlecity-LICENSE.txt and embedded in index.html.
// src/core/grid.ts 958ae5ea732638288834e7f32177eafdc7e0588d • resized river plain
export const SIZE_X = 27;
export const SIZE_Z = 12;
export const SIZE_Y = 32;
/** World height of one cell (one storey). */
export const CELL_H = 0.8;
/** World y of the sea surface: partway up level 0, below a beach top (h = 1). */
export const SEA_Y = 0.5 * CELL_H;
/** Geometry is chunked by column in CHUNK × CHUNK squares. */
export const CHUNK = 16;

export interface Cell {
  x: number;
  y: number;
  z: number;
}

/** x | z << 6 | y << 12. Sorting keys ascending sorts by y, then z, then x. */
export type CellKey = number;
/** Returned by neighbour helpers when the neighbour is outside the grid. */
export const NO_CELL: CellKey = -1;

export function key(x: number, y: number, z: number): CellKey {
  return x | (z << 6) | (y << 12);
}
export function unkey(k: CellKey): Cell {
  return { x: k & 63, y: k >> 12, z: (k >> 6) & 63 };
}
export function keyX(k: CellKey): number {
  return k & 63;
}
export function keyY(k: CellKey): number {
  return k >> 12;
}
export function keyZ(k: CellKey): number {
  return (k >> 6) & 63;
}
export function inBounds(x: number, y: number, z: number): boolean {
  return x >= 0 && x < SIZE_X && z >= 0 && z < SIZE_Z && y >= 0 && y < SIZE_Y;
}
export function inColumnBounds(x: number, z: number): boolean {
  return x >= 0 && x < SIZE_X && z >= 0 && z < SIZE_Z;
}
/** Index into per-column arrays (Terrain.height, Terrain.material). */
export function columnIndex(x: number, z: number): number {
  return x + z * SIZE_X;
}

/** 0 N (−z), 1 E (+x), 2 S (+z), 3 W (−x). Quarter turns clockwise seen from above. */
export type Dir4 = 0 | 1 | 2 | 3;
export const N: Dir4 = 0;
export const E: Dir4 = 1;
export const S: Dir4 = 2;
export const W: Dir4 = 3;
/** [dx, dz] per Dir4. */
export const DIR4: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export const DIR4_NAMES = ['n', 'e', 's', 'w'] as const;
export function opposite(d: Dir4): Dir4 {
  return ((d + 2) & 3) as Dir4;
}
export function turn(d: Dir4, quarterTurns: number): Dir4 {
  return ((((d + quarterTurns) % 4) + 4) % 4) as Dir4;
}

/** The side neighbour of a cell at the same level, or NO_CELL outside the grid. */
export function neighbor(k: CellKey, d: Dir4): CellKey {
  const x = (k & 63) + DIR4[d]![0];
  const z = ((k >> 6) & 63) + DIR4[d]![1];
  if (x < 0 || x >= SIZE_X || z < 0 || z >= SIZE_Z) return NO_CELL;
  return key(x, k >> 12, z);
}

// src/core/rand.ts 60774cf25992a1ff6d46d2bfe8a85c3730d1a818
function mix(h: number, k: number): number {
  // murmur3 32-bit round
  k = Math.imul(k, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  k = Math.imul(k, 0x1b873593);
  h ^= k;
  h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) | 0;
}

function fmix(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

const f64 = new Float64Array(1);
const u32 = new Uint32Array(f64.buffer);

/** A uint32 hash of a seed and any mix of numbers and strings. Order matters. */
export function hash(seed: number, ...parts: (number | string)[]): number {
  let h = mix(0x9747b28c, seed | 0);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]!;
    if (typeof p === 'number') {
      if (Number.isInteger(p) && p >= -0x80000000 && p <= 0xffffffff) {
        h = mix(h, p | 0);
      } else {
        f64[0] = p;
        h = mix(mix(h, u32[0]! | 0), u32[1]! | 0);
      }
      h = mix(h, 0x6e);
    } else {
      for (let j = 0; j < p.length; j++) h = mix(h, p.charCodeAt(j));
      h = mix(h, 0x73 + p.length);
    }
  }
  return fmix(h ^ parts.length);
}

/** A float in [0, 1). */
export function rand(seed: number, ...parts: (number | string)[]): number {
  return hash(seed, ...parts) / 4294967296;
}

// src/life/people/route.ts 2cb51aa557e9465a8815bd333841b35ea08162a6 • local graph contract
type StructureId = number;
export interface NavGraph {
  nodes: { cell: number; cost: number }[];
  links: { a: number; b: number; cost: number; via?: string; structure?: number }[];
  linkStart: number[];
  linkOf: number[];
  part: number[];
}
const NAV = { through: 25 };
export interface Route {
  /** Node indices from start to goal, both included. */
  nodes: readonly number[];
  /** links[i] joins nodes[i] and nodes[i + 1]. */
  links: readonly number[];
  cost: number;
}

export interface Router {
  readonly nav: NavGraph;
  /**
   * The cheapest route, or null if there is none. `free` names buildings the
   * walker may pass through at no extra cost (home, destination).
   */
  find(from: number, to: number, free?: readonly StructureId[]): Route | null;
  /** Searches run and routes served from memory, for tests and the benchmark. */
  readonly stats: { searches: number; hits: number; expanded: number };
  /** Makes crossing a node dearer by `extra` (0: as the graph says), for something standing there a while (L56's stalls). */
  setExtra(node: number, extra: number): void;
}

const CACHE_MAX = 600;

export function createRouter(nav: NavGraph): Router {
  const n = nav.nodes.length;
  const g = new Float64Array(n);
  const via = new Int32Array(n);
  /** Search stamp per node: opened in this search / closed in this search. */
  const opened = new Uint32Array(n);
  const closed = new Uint32Array(n);
  const xs = new Int16Array(n),
    zs = new Int16Array(n);
  const cost = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = keyX(nav.nodes[i]!.cell);
    zs[i] = keyZ(nav.nodes[i]!.cell);
    cost[i] = nav.nodes[i]!.cost;
  }
  let stamp = 0;
  const heap: number[] = [];
  const cache = new Map<string, Route | null>();
  const stats = { searches: 0, hits: 0, expanded: 0 };

  // A binary heap of (key, node) pairs. A node may be in it more than once (it is pushed again when a
  // cheaper way to it is found); the stale entries are skipped when they surface.
  const keys: number[] = [];
  const push = (node: number, k: number): void => {
    let i = heap.length;
    heap.push(node);
    keys.push(k);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p]! <= k) break;
      heap[i] = heap[p]!;
      keys[i] = keys[p]!;
      i = p;
    }
    heap[i] = node;
    keys[i] = k;
  };
  const pop = (): number => {
    const top = heap[0]!;
    const last = heap.pop()!;
    const lastKey = keys.pop()!;
    const size = heap.length;
    if (size > 0) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= size) break;
        if (c + 1 < size && keys[c + 1]! < keys[c]!) c++;
        if (keys[c]! >= lastKey) break;
        heap[i] = heap[c]!;
        keys[i] = keys[c]!;
        i = c;
      }
      heap[i] = last;
      keys[i] = lastKey;
    }
    return top;
  };

  const search = (from: number, to: number, free: readonly StructureId[]): Route | null => {
    stats.searches++;
    if (++stamp === 0xffffffff) {
      opened.fill(0);
      closed.fill(0);
      stamp = 1;
    }
    heap.length = 0;
    keys.length = 0;
    const tx = xs[to]!,
      tz = zs[to]!;
    // Every step costs at least 1 a cell, so the column distance never overestimates (but for the way
    // through a building, which the `through` cost keeps rare).
    const h = (i: number): number => Math.abs(xs[i]! - tx) + Math.abs(zs[i]! - tz);
    g[from] = 0;
    via[from] = -1;
    opened[from] = stamp;
    push(from, h(from));
    while (heap.length > 0) {
      const cur = pop();
      if (closed[cur] === stamp) continue;
      closed[cur] = stamp;
      stats.expanded++;
      if (cur === to) break;
      for (let k = nav.linkStart[cur]!; k < nav.linkStart[cur + 1]!; k++) {
        const li = nav.linkOf[k]!;
        const link = nav.links[li]!;
        const next = link.a === cur ? link.b : link.a;
        if (closed[next] === stamp) continue;
        let step = link.cost + (cost[cur]! + cost[next]!) * 0.5;
        if (link.via === 'interior' && !free.includes(link.structure!)) step += NAV.through;
        const score = g[cur]! + step;
        if (opened[next] === stamp && score >= g[next]!) continue;
        opened[next] = stamp;
        g[next] = score;
        via[next] = li;
        push(next, score + h(next));
      }
    }
    if (closed[to] !== stamp) return null;
    const nodes: number[] = [to];
    const links: number[] = [];
    for (let cur = to; via[cur] !== -1;) {
      const li = via[cur]!;
      const link = nav.links[li]!;
      cur = link.a === cur ? link.b : link.a;
      links.push(li);
      nodes.push(cur);
    }
    nodes.reverse();
    links.reverse();
    return { nodes, links, cost: g[to]! };
  };

  return {
    nav,
    stats,
    setExtra(node, extra) {
      if (node < 0 || node >= n) return;
      const want = nav.nodes[node]!.cost + extra;
      if (cost[node] === want) return;
      cost[node] = want;
      cache.clear();
    },
    find(from, to, free = []) {
      if (from < 0 || to < 0 || from >= n || to >= n) return null;
      if (from === to) return { nodes: [from], links: [], cost: 0 };
      if (nav.part[from] !== nav.part[to]) return null;
      const id = `${from}>${to}>${free.length === 0 ? '' : [...free].sort((a, b) => a - b).join(',')}`;
      const hit = cache.get(id);
      if (hit !== undefined) {
        stats.hits++;
        return hit;
      }
      const route = search(from, to, free);
      if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
      cache.set(id, route);
      return route;
    },
  };
}
