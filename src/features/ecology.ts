import { cell, Land, px, pz, N, L } from './land';
import { dist, type Point } from '../config/scene';
import type { Batch } from './sculpture/createSculpture';
const { sin, cos } = Math;
export function ecology(land: Land, h: Float32Array, b: Batch) {
  const a = b.add;
  const clear = new Float32Array(L),
    parents = new Int32Array(L),
    queue = new Int32Array(L);
  let route: number[] = [],
    lakes: number[] = [],
    fish: number[] = [],
    nextSurvey = -1,
    last = 0,
    nextGrazing = 0;
  let sheep: Point = [land.cfg.mill[0], land.cfg.mill[1] + 1.42];
  function dry(i: number) {
    return (
      land.coast[i] > 0.76 &&
      land.hole[i] + land.ridge[i] + land.castle[i] < 0.12 &&
      land.wet[i] < 0.01 &&
      land.legal([px(i), pz(i)]) &&
      !land.items.some((o) => Math.hypot(px(i) - o.p[0], pz(i) - o.p[1]) < 0.45)
    );
  }
  function pasture() {
    const origin = cell(...sheep);
    let head = 0,
      tail = 1,
      best = origin,
      score = 0;
    parents.fill(-1);
    parents[origin] = origin;
    queue[0] = origin;
    while (head < tail) {
      const k = queue[head++];
      for (const d of [-2, 2, 2 * N, -2 * N]) {
        const j = k + d;
        if (parents[j] !== -1 || !dry(j) || Math.abs(h[k] - h[j]) > 0.17) continue;
        parents[j] = k;
        queue[tail++] = j;
        const range = Math.hypot(px(j) - sheep[0], pz(j) - sheep[1]);
        const weight =
          land.growth[j] * 2.7 + land.turf[j] * 0.32 + 0.4 * sin(j * 1.22 + last) - 0.099 * range;
        if (
          range > 0.87 &&
          weight > score &&
          land.cfg.buds.every((p) => dist(p, [px(j), pz(j)]) > 0.78)
        ) {
          score = weight;
          best = j;
        }
      }
    }
    route = [];
    while (best !== origin) {
      route.push(best);
      best = parents[best];
    }
  }
  function survey() {
    lakes = [];
    fish = [];
    for (let i = 0; i < L; i++) clear[i] = land.wetAge[i] > 1.22 && land.wet[i] > 0.046 ? 100 : 0;
    for (let i = N; i < L - N; i++)
      if (clear[i]) clear[i] = Math.min(clear[i], clear[i - N] + 1, clear[i - 1] + 1);
    for (let i = L - N - 1; i > N; i--)
      if (clear[i]) {
        clear[i] = Math.min(clear[i], clear[i + 1] + 1, clear[i + N] + 1);
        if (
          clear[i] >= 3 &&
          i % 31 === 0 &&
          Math.hypot(px(i) - land.cfg.spring[0], pz(i) - land.cfg.spring[1]) > 1.4
        )
          fish.push(i);
      }
    for (let i = N; i < L - N; i++)
      if (
        clear[i] >= 6 &&
        clear[i] >= Math.max(clear[i + N], clear[i - N], clear[i - 1], clear[i + 1]) &&
        Math.hypot(px(i) - land.cfg.spring[0], pz(i) - land.cfg.spring[1]) > 1.39 &&
        lakes.length < 5 &&
        lakes.every((k) => Math.hypot(px(i) - px(k), pz(i) - pz(k)) > 1.6)
      )
        lakes.push(i);
  }
  function drawDuck(x: number, z: number, t: number, s: number) {
    const dx = cos(t),
      dz = sin(t),
      y = h[cell(x, z)] + 0.017;
    if (land.wet[cell(x, z)] < 0.035) return;
    b.shade(x, y, z, 0.245 * s);
    a('ball', x, y + 0.085 * s, z, 0.23 * s, 0.154 * s, 0.162 * s, 0xfffbdf, 0, -t);
    a(
      'ball',
      x + 0.131 * s * dx,
      y + 0.249 * s,
      z + 0.131 * s * dz,
      0.122 * s,
      0.128 * s,
      0.117 * s,
      0xffedb2,
    );
    a(
      'ball',
      x + 0.26 * s * dx,
      y + 0.226 * s,
      z + 0.26 * s * dz,
      0.092 * s,
      0.037 * s,
      0.072 * s,
      0xff9038,
      0,
      -t,
    );
    for (const k of [-1, 1]) {
      a(
        'ball',
        x + s * (0.182 * dx + k * 0.087 * dz),
        y + 0.283 * s,
        z + s * (0.182 * dz - k * 0.087 * dx),
        0.021 * s,
        0.026 * s,
        0.021 * s,
        0x281419,
      );
      a(
        'ball',
        x + 0.13 * s * k * dz,
        y + 0.118 * s,
        z - 0.13 * s * k * dx,
        0.134 * s,
        0.079 * s,
        0.06 * s,
        0xffdf8f,
        0,
        -t,
      );
    }
  }
  function animate(t: number) {
    const dt = Math.max(0, Math.min(0.06, t - last));
    last = t;
    if (t > nextSurvey) {
      survey();
      nextSurvey = t + 0.44;
    }
    for (const i of lakes) {
      const x = px(i),
        z = pz(i),
        age = land.wetAge[i],
        angle = t * 0.67 + i;
      if (age < 1.2) continue;
      for (let j = 0; j < 3; j++) {
        const u = x + 0.36 * sin(i + j * 0.81),
          v = z + 0.39 * cos(i + j * 0.81),
          k = cell(u, v);
        if (land.wet[k] < 0.03) continue;
        const y = h[k] + 0.022;
        a('ball', u, y, v, 0.114, 0.022, 0.098, 0x65a942, 0, j);
        if (j === 1)
          for (let k = 0; k < 6; k++)
            a(
              'chip',
              u + 0.043 * sin(k),
              y + 0.035,
              v + 0.043 * cos(k),
              0.034,
              0.046,
              0.047,
              k % 2 ? 0xff9db0 : 0xffebf5,
              0,
              k,
            );
      }
      if (age > 2.1)
        drawDuck(
          x + 0.245 * sin(angle),
          z - 0.245 * cos(angle),
          angle,
          Math.min(1, (age - 2.1) * 1.44),
        );
      if (age > 3.5 && clear[i] >= 8)
        drawDuck(x + 0.32 * sin(angle - 1.66), z - 0.32 * cos(angle - 1.66), angle - 1.66, 0.58);
    }
    for (let j = 0; j < Math.min(fish.length, 16); j++) {
      const i = fish[Math.floor((fish.length * j) / Math.min(16, fish.length))];
      if (land.wet[i] < 0.03) continue;
      const u = t * 1.45 + j * 2.2,
        x = px(i) + 0.12 * sin(u),
        z = pz(i) - 0.14 * cos(u),
        y = h[cell(x, z)] + 0.014;
      a('chip', x, y, z, 0.109, 0.031, 0.044, j % 2 ? 0xffa84f : 0xf6d596, 0, -u);
      a(
        'chip',
        x - 0.088 * cos(u),
        y,
        z - 0.088 * sin(u),
        0.042,
        0.016,
        0.041,
        0xff7233,
        0,
        -u + 0.42 * sin(t * 12),
      );
    }
    // A sheet of spray forms on the low side of a running spillway.
    const water = land.water;
    let drops = 0;
    for (let k = 0; k < water.count && drops < 44; k++) {
      const i = water.cells[k];
      if (
        land.wet[i] < 0.006 ||
        land.ridge[i] < 0.21 ||
        land.level[i] !== 0 ||
        water.speed[i] < 0.06
      )
        continue;
      const j = i * 4,
        dx = water.flux[j] - water.flux[j + 1],
        dz = water.flux[j + 2] - water.flux[j + 3];
      const length = Math.hypot(dx, dz);
      if (length < 0.001) continue;
      const u = (t * 2.35 + i * 0.151) % 1,
        r = 0.009 + 0.026 * sin(Math.PI * u);
      a(
        'chip',
        px(i) + (dx / length) * u * 0.26,
        h[i] + 0.018 + 0.121 * sin(Math.PI * u),
        pz(i) + (dz / length) * u * 0.26,
        r,
        r * 1.34,
        r,
        0xf1fffe,
      );
      drops++;
    }
    // Submerged schools softly follow the outside contour of the bay.
    for (let j = 0; j < 14; j++) {
      const k = j % 7,
        angle = t * 0.108 + k * 0.043 + (j < 7 ? 1.22 : 4.66),
        r = 0.995 + 0.042 * sin(k * 7);
      const x = 12.1 * r * cos(angle),
        z = 11.4 * r * sin(angle) - 1.38;
      const yaw = -Math.atan2(11.4 * cos(angle), -12.1 * sin(angle));
      a('chip', x, 0.012, z, 0.128, 0.019, 0.057, 0x328d94, 0, yaw);
      a(
        'chip',
        x - 0.119 * cos(yaw),
        0.014,
        z + 0.119 * sin(yaw),
        0.046,
        0.016,
        0.067,
        0x3e989f,
        0,
        yaw + 0.48 * sin(t * 10 + j),
      );
    }
    if (!dry(cell(...sheep))) {
      const nearby = Array.from({ length: 100 }, (_, j): Point => [
        sheep[0] + 0.23 * Math.sqrt(j) * cos(j * 2.4),
        sheep[1] + 0.23 * Math.sqrt(j) * sin(j * 2.4),
      ]).find((p) => dry(cell(...p)));
      if (nearby) sheep = nearby;
      route = [];
      nextGrazing = t + 0.6;
    }
    if (t >= nextGrazing && !route.length) {
      pasture();
      nextGrazing = t + 4.6;
    }
    const step = route.at(-1);
    if (step !== undefined) {
      const dx = px(step) - sheep[0],
        dz = pz(step) - sheep[1],
        r = Math.hypot(dx, dz),
        k = Math.min((0.77 * dt) / Math.max(r, 0.00001), 1);
      if (!dry(step)) {
        route = [];
        nextGrazing = t + 0.38;
      } else {
        sheep = [sheep[0] + k * dx, sheep[1] + k * dz];
        if (r < 0.05) route.pop();
      }
    }
    return {
      ducklings: lakes.some((i) => land.wetAge[i] > 3.5 && clear[i] >= 8),
      pos: dry(cell(...sheep)) ? sheep : undefined,
      walking: route.length > 0,
      sign: step !== undefined && px(step) < sheep[0] ? -1 : 1,
    };
  }
  return animate;
}
