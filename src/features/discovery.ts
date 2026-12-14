import { cell, Land, L, N, px, pz } from './land';
import type { Point } from '../config/scene';

export const discoveries = [
  ['花间来客', '把水引到任意一朵花旁，等蝴蝶来采蜜。', '花开了，蝴蝶也来了'],
  ['会唱歌的水车', '把水潭接到木轮下的沟槽，再把另一头挖到海边。', '水车转起来了 · 试试拦住上游'],
  ['南瓜熟了', '把河挖到稻草人脚边，浇透菜畦。', '一地小南瓜 · 点一下收瓜'],
  ['池塘一家', '把深塘接上活水，给小鸭留一片宽水面。', '水塘里来了鸭宝宝'],
  ['树上的甜点', '在新河岸的绿草上种棵树，苹果熟了点一下。', '苹果成熟了 · 点果树摇一摇'],
  ['顺水出海', '挖一条连续的河通到沙滩外，小帆船就会出发。', '小船出海了 · 看看谁来迎接它'],
  ['瀑布飞虹', '挖开山顶湖，让湖水跌入下一层浅滩。', '湖水落下，水雾里出现了彩虹'],
  ['贝壳藏着光', '引水到沙滩上的彩贝旁，等它张开双壳。', '珍珠露出来了 · 断水后贝壳会合上'],
] as const;
export function farmMoisture(land: Land) {
  const [x, z] = land.cfg.patch;
  let wet = 0;
  for (const sign of [-1, 1])
    for (let j = -4; j <= 4; j++) {
      wet = Math.max(
        wet,
        land.growth[cell(x + 0.21 * j, z + 0.49 * sign)],
        land.growth[cell(x + 0.91 * sign, z + 0.12 * j)],
      );
    }
  return wet;
}
// Only the net flux along the axle's perpendicular can drive the paddles.
// A full but still basin has zero torque.
export function current(land: Land) {
  const [x, z] = land.cfg.wheel;
  let total = 0,
    n = 0;
  for (let j = -2; j <= 2; j++)
    for (let k = -2; k <= 2; k++) {
      const i = cell(x + j * 0.1, z + k * 0.1);
      if (land.wet[i] < 0.013) continue;
      const f = land.water.flux;
      total += f[4 * i] - f[4 * i + 1];
      n++;
    }
  return n >= 4 ? total / n : 0;
}
// The skiff travels through the same wet cells as the simulation. Prefer a
// broad navigable centreline, and never cross a dry dam or a closed gate.
export class Passage {
  parent = new Int32Array(L);
  queue = new Int32Array(L);
  constructor(readonly land: Land) {}
  path(origin: Point) {
    const l = this.land,
      q = this.queue,
      prev = this.parent;
    const first = cell(...origin);
    if (l.wet[first] < 0.012) return [];
    let tail = 1;
    q[0] = first;
    prev.fill(-1);
    prev[first] = first;
    for (let j = 0; j < tail; j++) {
      const i = q[j];
      for (const o of [1, -1, N, -N]) {
        const k = i + o;
        if (prev[k] !== -1) continue;
        if (
          l.water.drains[k] &&
          l.water.bed[k] < 0.3 &&
          l.hole[k] > 0.24 &&
          l.water.speed[i] > 0.003
        ) {
          const path = [k];
          for (let c = i; c !== first; c = prev[c]) path.push(c);
          path.push(first);
          return path.reverse();
        }
        if (l.wet[k] < 0.0045 || l.water.bed[k] > 0.51) continue;
        const edge = o === 1 || o === -1 ? N : 1;
        if (l.wet[k + edge] < 0.003 && l.wet[k - edge] < 0.003) continue;
        prev[k] = i;
        q[tail++] = k;
      }
    }
    return [];
  }
}

// Only the wet component connected to the summit lake can feed the upper fall.
// Sample outgoing flux across the rim so that a lower spring, a full but still
// pond, or water left below a closed dam cannot keep the rainbow lit.
export function summitSpray(land: Land) {
  const queue = new Int32Array(L),
    seen = new Uint32Array(L),
    offsets = [1, -1, N, -N];
  const source = cell(...land.lake),
    crest = land.shelf[source];
  let generation = 0;
  return (): Point | undefined => {
    const { shelf, water: w } = land;
    if (w.depth[source] < 0.001) return;
    let begin = 0,
      end = 1,
      total = 0,
      x = 0,
      z = 0;
    queue[0] = source;
    seen[source] = ++generation;
    while (begin < end) {
      const i = queue[begin++];
      for (let a = 0; a < 4; a++) {
        const j = i + offsets[a];
        if (seen[j] === generation || w.depth[j] < 0.00045) continue;
        if (shelf[j] > crest - 0.85) {
          queue[end++] = j;
          seen[j] = generation;
          continue;
        }
        const flow = w.flux[i * 4 + a];
        if (flow < 0.00043 || w.bed[i] + w.depth[i] - w.bed[j] - w.depth[j] < 0.12) continue;
        total += flow;
        x += flow * px(j);
        z += flow * pz(j);
      }
    }
    if (total > 0.001) return [x / total, z / total];
  };
}
