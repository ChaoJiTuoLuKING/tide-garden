import { cell, type Land, px, pz, step } from './land';
import { Passage } from './discovery';
import { type Point, dist } from '../config/scene';
import type { Batch } from './sculpture/createSculpture';
const { sin, cos, PI } = Math;
export function voyage(
  land: Land,
  heights: Float32Array,
  b: Batch,
  mark: (i: number) => void,
  splash: (p: Point, t: number, c: number, n: number) => void,
) {
  const a = b.add,
    water = new Passage(land);
  let route: number[] = [],
    progress = 0,
    delay = 0,
    atSea = 0,
    heading = 0;
  function reset(wait = 0) {
    route = [];
    progress = 0;
    delay = wait;
    atSea = 0;
  }
  function skiff(x: number, y: number, z: number, yaw: number, s: number) {
    const X = sin(yaw),
      Z = cos(yaw);
    a('ball', x, y, z, 0.167 * s, 0.108 * s, 0.352 * s, 0xc34728, 0, yaw);
    a('ball', x, y + 0.05 * s, z, 0.159 * s, 0.064 * s, 0.328 * s, 0xffecb6, 0, yaw);
    a('tube', x, y + 0.33 * s, z, 0.016 * s, 0.65 * s, 0.016 * s, 0x744027);
    for (let j = 0; j < 12; j++) {
      const u = (1 - j / 12) * 0.246 * s;
      a(
        'box',
        x - X * u * 0.51,
        y + (0.155 + 0.039 * j) * s,
        z - Z * u * 0.51,
        0.045 * s,
        0.042 * s,
        u,
        j < 3 ? 0xff5736 : 0xfff9df,
        0,
        yaw,
      );
      a(
        'box',
        x + X * u * 0.52,
        y + (0.163 + 0.029 * j) * s,
        z + Z * u * 0.52,
        0.035 * s,
        0.032 * s,
        u * 0.79,
        0xffad24,
        0,
        yaw,
      );
    }
    a(
      'box',
      x - 0.078 * X * s,
      y + 0.62 * s,
      z - 0.078 * Z * s,
      0.046 * s,
      0.083 * s,
      0.17 * s,
      0xfa4835,
      0,
      yaw,
    );
    for (const side of [-1, 1])
      a(
        'ball',
        x + s * (-0.28 * X + 0.162 * side * Z),
        y - 0.04 * s,
        z + s * (-0.28 * Z - 0.162 * side * X),
        0.026 * s,
        0.022 * s,
        0.186 * s,
        0xebffff,
        0,
        yaw - 0.28 * side,
      );
  }
  function animate(dt: number, t: number) {
    delay -= dt;
    if (!route.length) {
      if (delay > 0) return;
      delay = 0.55;
      route = water.path(land.cfg.spring);
      if (!route.length) return;
      // Launch downstream of the paddle wheel or low bridges.
      for (let j = 0; j < route.length; j++) {
        const p: Point = [px(route[j]), pz(route[j])];
        if (
          dist(p, land.cfg.wheel) < 0.99 ||
          land.items.some((o) => (o.mode === 'bridge' || o.mode === 'gate') && dist(o.p, p) < 1)
        )
          progress = j + 1;
      }
      if (progress >= route.length - 2) {
        reset(0.8);
        return;
      }
      heading = 0;
    }
    const end = route.length - 1;
    if (progress < end) {
      const i = Math.floor(progress),
        k = route[i],
        m = route[i + 1],
        u = progress - i;
      if (
        land.wet[k] < 0.003 ||
        land.water.bed[k] > 0.51 ||
        (i + 1 < end && (land.wet[m] < 0.003 || land.water.bed[m] > 0.51))
      ) {
        reset(0.6);
        return;
      }
      const from = route[Math.max(0, i - 2)],
        to = route[Math.min(end, i + 4)];
      const delta = Math.atan2(px(to) - px(from), pz(to) - pz(from)) - heading;
      heading += Math.atan2(sin(delta), cos(delta)) * Math.min(1, dt * 14);
      skiff(
        px(k) * (1 - u) + px(m) * u,
        heights[k] * (1 - u) + heights[m] * u + 0.057 + 0.014 * sin(6 * t),
        pz(k) * (1 - u) + pz(m) * u,
        heading,
        1,
      );
      progress += (dt * (1.25 + Math.min(0.85, land.water.speed[k] * 18))) / step;
      return;
    }
    mark(5);
    const x = px(route[end]),
      z = pz(route[end]),
      yaw = Math.atan2(x, z),
      X = sin(yaw),
      Z = cos(yaw),
      d = atSea * 1.21;
    skiff(x + d * X, 0.06 + 0.018 * sin(6 * t), z + d * Z, yaw, Math.min(1, (3.5 - atSea) * 2));
    for (const sign of [-1, 1]) {
      const f = (atSea - (sign === 1 ? 0.85 : 1.38)) / 1.28;
      if (f < 0 || f > 1) continue;
      const u = f * PI,
        h = 1.18 * sin(u) - 0.32,
        along = 1.32 + f * 1.64,
        dx = x + X * along + sign * 0.82 * Z,
        dz = z + Z * along - sign * 0.82 * X;
      if (land.coast[cell(dx, dz)] > 0) continue;
      const pitch = (f - 0.5) * 2.38,
        c = cos(pitch),
        s = sin(pitch);
      function part(
        forward: number,
        up: number,
        side: number,
        w: number,
        H: number,
        l: number,
        color: number,
      ) {
        const reach = forward * c + up * s;
        a(
          'ball',
          dx + X * reach + Z * side,
          h + up * c - forward * s,
          dz + Z * reach - X * side,
          w,
          H,
          l,
          color,
          pitch,
          yaw,
        );
      }
      part(0, 0, 0, 0.17, 0.195, 0.47, 0x4195b7);
      part(0.054, -0.077, 0, 0.151, 0.141, 0.416, 0xd0faf9);
      part(0.421, -0.034, 0, 0.091, 0.063, 0.18, 0x63bacc);
      part(-0.125, 0.15, 0, 0.045, 0.158, 0.088, 0x317c9f);
      part(-0.418, 0, 0, 0.101, 0.105, 0.203, 0x4195b7);
      for (const j of [-1, 1]) {
        part(0.258, 0.042, j * 0.14, 0.026, 0.031, 0.031, 0x16354a);
        part(-0.56, 0, j * 0.111, 0.18, 0.038, 0.105, 0x417fa4);
        part(0.04, -0.05, j * 0.171, 0.141, 0.046, 0.084, 0x3c8cb1);
      }
      if (f < dt / 1.28 || (f >= 0.9 && f - dt / 1.28 < 0.9)) splash([dx, dz], t, 0xe6ffff, 14);
    }
    atSea += dt;
    if (atSea >= 3.5) reset(4);
  }
  return { reset, animate };
}
