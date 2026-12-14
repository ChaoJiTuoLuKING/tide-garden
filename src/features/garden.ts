import * as T from 'three';
import { random, dist, smooth, type Point } from '../config/scene';
import { Land, cell, N } from './land';
import { createSculpture, type Batch } from './sculpture/createSculpture';

const tau = Math.PI * 2,
  { sin, cos } = Math;
function plant(
  b: Batch,
  x: number,
  y: number,
  z: number,
  s: number,
  seed: number,
  land: Land,
  pine = false,
) {
  const rng = random(seed),
    colors = land.cfg.trees,
    a = b.add;
  b.shade(x, y, z, s * 0.76);
  a('taper', x, y + s * 0.47, z, 0.09 * s, s, 0.09 * s, 0x805338, 0, 0, 0.08);
  if (pine) {
    for (let i = 0; i < 3; i++) {
      const r = s * (0.51 - i * 0.098);
      a(
        'cone',
        x,
        y + s * (0.64 + i * 0.35),
        z,
        r,
        s * 0.94,
        r,
        [0x266856, 0x328468, 0x56a468][i],
        0,
        rng(),
      );
    }
  } else {
    const base = Math.floor(rng() * colors.length);
    for (let i = 0; i < 7; i++) {
      const t = i * 2.4,
        r = i ? (0.25 + rng() * 0.19) * s : 0,
        h = i ? 0.76 + rng() * 0.4 : 1.34;
      const u = x + sin(t) * r,
        v = z + cos(t) * r,
        size = (i ? 0.28 + rng() * 0.16 : 0.41) * s;
      if (i % 2)
        a(
          'tube',
          x + sin(t) * r * 0.49,
          y + s * 0.72,
          z + cos(t) * r * 0.49,
          0.045 * s,
          s * 0.65,
          0.045 * s,
          0x855332,
          0,
          t - Math.PI / 2,
          0.58,
        );
      a(
        'ball',
        u,
        y + s * h,
        v,
        size * 1.11,
        size * 0.94,
        size,
        colors[(base + (rng() > 0.66 ? 1 : 0)) % colors.length],
        rng(),
        rng(),
      );
      if (land.id !== 1) {
        const leaf =
          land.id === 0
            ? [0x9fce54, 0x5d9c3f, 0xc6d966, 0x70ad39]
            : [0xffbc45, 0xff983b, 0xed7028, 0xd85b2a];
        for (let j = 0; j < 15; j++) {
          const angle = j * 2.4,
            dy = 0.97 - j * 0.091,
            k = Math.sqrt(1 - dy * dy);
          a(
            'chip',
            u + size * sin(angle) * k * 1.01,
            y + s * h + size * dy * 0.86,
            v + size * cos(angle) * k,
            size * 0.284,
            size * 0.134,
            size * 0.34,
            leaf[(seed + j + i) % 4],
            -0.51,
            angle,
            0.41,
          );
        }
      }
      if (land.id === 1)
        for (let j = 0; j < 5; j++)
          a(
            'chip',
            u + size * sin(j * 2) * 0.81,
            y + s * h + size * 0.48,
            v + size * cos(j * 2) * 0.81,
            s * 0.065,
            s * 0.064,
            s * 0.071,
            j % 2 ? 0xffdad6 : 0xffecdb,
          );
    }
  }
}
function flower(b: Batch, x: number, y: number, z: number, r: number, c: string) {
  b.add('chip', x, y + r, z, 0.012, r, 0.012, 0x658535);
  for (let j = 0; j < 5; j++)
    b.add(
      'chip',
      x + sin((j * tau) / 5) * r * 0.57,
      y + 2 * r,
      z + cos((j * tau) / 5) * r * 0.57,
      r * 0.48,
      r * 0.31,
      r * 0.56,
      c,
      0,
      (j * tau) / 5,
    );
  b.add('chip', x, y + r * 2.21, z, r * 0.36, r * 0.25, r * 0.36, 0xffb12a);
}
const petals = ['#fffbe7', '#ffb61d', '#ff8353', '#ffe761', '#fffdf7', '#ff8b87', '#b597fc'];
export function garden(
  scene: T.Scene,
  land: Land,
  heights: Float32Array,
  clock: { value: number },
) {
  const { cfg, id } = land,
    base = createSculpture(scene, 2300),
    dynamic = createSculpture(scene, 10100, clock),
    a = base.add;
  const rng = random(cfg.seed),
    [sx, sz] = cfg.spring;
  const stones = () => cfg.rocks[Math.floor(rng() * 4)];
  const ground = (x: number, z: number) => land.base[cell(x, z)];
  // Satellite reefs, tiny wooded islets and low coastal stones.
  for (let i = 0; i < 28; i++) {
    const t = i * 2.4 + id,
      far = i < 10 ? 1.65 + rng() * 0.33 : 1.13 + rng() * 0.23;
    const x = sin(t) * 11.2 * far,
      z = cos(t) * 10.32 * far - 1.38;
    if (
      (Math.abs(x) < 5 && z > 3.5) ||
      (x > 6.8 && x < 9.8 && z > -3.7 && z < 2.7) ||
      (Math.abs(x) < 4.2 && z < -4.5 && z > -8.8)
    )
      continue;
    const m = i < 10 ? 0.51 + rng() * 0.54 : 0.18 + rng() * 0.38;
    a('disk', x, 0.017, z, m * 2.52, 1, m * 2.3, 0x27595b);
    a('disk', x, 0.021, z, m * 1.77, 1, m * 1.51, 0xdefbee);
    for (let k = 0; k < 6; k++) {
      let r = m * (k === 0 ? 1 : rng() * 0.51 + 0.2);
      a(
        'rock',
        x + (k ? sin(k * 2) * m : 0),
        -0.08,
        z + (k ? cos(k * 2) * m * 0.78 : 0),
        r,
        r * (k ? 0.74 : 1.12),
        r * 0.87,
        stones(),
        0.17,
        rng(),
        0.24,
      );
    }
    if (i < 10) {
      a('rock', x, m * 0.76, z, m * 0.83, 0.19, m * 0.71, 0x83b657);
      for (let k = 0; k < 3; k++)
        plant(
          base,
          x + sin(k * 2) * m * 0.37,
          m * 0.84,
          z + cos(k * 2) * m * 0.34,
          0.46 + rng() * 0.49,
          50 + i + k,
          land,
          id !== 1,
        );
    }
  }
  // Tiny hand-built pier.
  const side = id === 1 ? -1 : 1,
    dx = 7.86 * side,
    dz = 3.39;
  for (let j = 0; j < 13; j++) {
    const x = dx + side * j * 0.202,
      z = dz + j * 0.125;
    a(
      'box',
      x,
      0.717,
      z,
      0.226,
      0.095,
      0.88 + rng() * 0.078,
      j % 3 ? 0xb97442 : 0xd59153,
      0,
      -side * 0.557,
    );
    if (j % 5 === 1)
      for (const k of [-1, 1]) {
        const u = x - k * 0.21 * side,
          v = z + k * 0.355;
        a('tube', u, 0.435, v, 0.066, 1.06, 0.066, 0x6c4430);
        a('tube', u, 0.94, v, 0.074, 0.048, 0.074, 0xf7dcaa);
      }
  }
  function beach(a: Batch['add']) {
    const rng = random(523);
    // Hand-scattered beach details.
    for (let i = 0; i < 1010; i++) {
      const x = (rng() - 0.5) * 19,
        z = (rng() - 0.5) * 14,
        k = cell(x, z),
        h = ground(x, z),
        r = 0.014 + rng() ** 3 * 0.06,
        tilt = rng() * 0.33,
        turn = rng() * 6;
      if (
        land.wet[k] > 0.006 ||
        land.rise[k] > 0.01 ||
        land.castle[k] > 0.05 ||
        land.ridge[k] > 0.04 ||
        h < 0.03 ||
        land.turf[k] > 0.45 ||
        land.hole[k] > 0.38
      )
        continue;
      if (i % 34 === 0) {
        for (let j = 0; j < 5; j++)
          a(
            'chip',
            x + 0.075 * sin((j * tau) / 5),
            h + 0.031,
            z + 0.075 * cos((j * tau) / 5),
            0.054,
            0.043,
            0.112,
            0xf57b48,
            0,
            (j * tau) / 5,
          );
        a('chip', x, h + 0.048, z, 0.076, 0.046, 0.076, 0xff965b);
      } else
        a('chip', x, h + 0.005, z, r, r * 0.4, r * 0.71, i % 3 ? 0xe2b781 : 0xfff6d7, tilt, turn);
    }
  }
  base.flush();
  const grove: Point[] = [];
  for (let i = 0; i < 855; i++) {
    const x = (rng() - 0.5) * 20.1,
      z = (rng() - 0.5) * 18.1 - 1.38,
      k = cell(x, z),
      p: Point = [x, z];
    if (
      (z < sz - 0.65 && Math.abs(x - sx) < 1.57 && z > sz - 6.6) ||
      land.turf[k] < 0.73 ||
      dist(p, land.lake) < 2.05 ||
      Math.abs(heights[k + 2] - heights[k - 2]) +
        Math.abs(heights[k + 2 * N] - heights[k - 2 * N]) >
        0.55 ||
      land.coast[k] < 0.78 ||
      dist(p, cfg.mill) < 1.24 ||
      dist(p, cfg.spring) < 1.46 ||
      dist(p, cfg.fort) < 1.5 ||
      dist(p, cfg.patch) < 1.82 ||
      dist(p, cfg.wheel) < 1.55 ||
      cfg.shells.some((q) => dist(p, q) < 1.21) ||
      cfg.buds.some((q) => dist(p, q) < 1.2) ||
      grove.some((q) => dist(p, q) < 0.74) ||
      (z > 1.2 && Math.abs(x) < 4.5)
    )
      continue;
    grove.push(p);
  }
  function refresh() {
    dynamic.reset();
    beach(dynamic.add);
    const rand = random(444),
      d = dynamic.add;
    for (const p of grove) {
      const k = cell(...p),
        scale = (0.52 + rand() * 0.73) * (land.shelf[k] > 0.1 ? 0.82 : 1),
        seed = Math.round(rand() * 10000);
      if (
        land.wet[k] > 0.014 ||
        land.hole[k] + land.ridge[k] + land.castle[k] > 0.24 ||
        land.items.some((o) => dist(o.p, p) < 0.84)
      )
        continue;
      plant(dynamic, p[0], heights[k], p[1], scale, seed, land, id !== 1 && seed % 3 === 0);
    }
    for (let j = 0; j < 145; j++) {
      const x = 8.05 * sin(j * 13.45),
        z = 5.9 * cos(j * 4.31),
        k = cell(x, z),
        r = land.growth[k];
      if (
        land.wet[k] > 0.012 ||
        r < 0.56 ||
        land.turf[k] > 0.44 ||
        dist(cfg.spring, [x, z]) < 1.54 ||
        dist(cfg.patch, [x, z]) < 1.69 ||
        dist(cfg.wheel, [x, z]) < 1.25 ||
        land.coast[k] < 1 ||
        land.hole[k] + land.ridge[k] + land.castle[k] > 0.05 ||
        cfg.shells.some((p) => dist(p, [x, z]) < 1) ||
        cfg.buds.some((p) => dist(p, [x, z]) < 1) ||
        land.items.some((o) => dist(o.p, [x, z]) < 0.89)
      )
        continue;
      plant(dynamic, x, heights[k], z, (r - 0.55) * 1.64, j * 6, land, j % 3 === 0);
    }
    for (let i = 0; i < 12660; i++) {
      const x = rand() * 21 - 10.5,
        z = rand() * 19.2 - 11,
        k = cell(x, z),
        size = rand(),
        v = rand(),
        q = rand();
      const g = Math.max(land.turf[k], land.growth[k]);
      if (
        land.wet[k] > 0.008 ||
        Math.abs(heights[k + 1] - heights[k - 1]) + Math.abs(heights[k + N] - heights[k - N]) >
          0.45 ||
        g < 0.31 + 0.5 * v ||
        land.hole[k] + land.ridge[k] + land.castle[k] > 0.19 ||
        land.gate[k] > 0 ||
        cfg.shells.some((p) => dist(p, [x, z]) < 0.52) ||
        dist(cfg.patch, [x, z]) < 1.1 ||
        dist(cfg.wheel, [x, z]) < 0.93 ||
        land.coast[k] < 0.4
      )
        continue;
      const y = heights[k] - 0.016;
      if (i % 8 === 0)
        flower(dynamic, x, y, z, (0.044 + size * 0.06) * g, petals[Math.floor(q * petals.length)]);
      else if (i % 13 === 0)
        d(
          'ball',
          x,
          y,
          z,
          0.1 + size * 0.16,
          size * 0.21 * g + 0.045,
          0.134 + size * 0.12,
          q > 0.45 ? 0x78ae46 : 0x578f42,
          0,
          q * 5,
        );
      else
        for (let j = -1; j <= 1; j++)
          d(
            'chip',
            x + j * 0.032,
            y + 0.053 * g,
            z,
            0.021,
            (size * 0.094 + 0.039) * g,
            0.019,
            q > 0.49 ? 0x69a339 : 0xb6d74f,
            0,
            q * 4,
            j * 0.45,
          );
    }
    for (const o of land.items)
      if (o.mode === 'tree')
        plant(
          dynamic,
          o.p[0],
          heights[cell(...o.p)],
          o.p[1],
          1.14,
          Math.round((o.p[0] + 9) * 42),
          land,
        );
    for (let i = 0; i < cfg.buds.length; i++) {
      const [x, z] = cfg.buds[i],
        g = land.growth[cell(x, z)],
        y = heights[cell(x, z)];
      const c = [0xff594a, 0xffae19, 0xd365e3][i],
        light = [0xffa88f, 0xffe667, 0xffb4f4][i];
      dynamic.shade(x, y, z, 0.55);
      d('tube', x, y + 0.25 + g * 0.17, z, 0.034, 0.52 + g * 0.34, 0.034, 0x54843b);
      for (let j = 0; j < 7; j++) {
        const t = (j * tau) / 7;
        d(
          'ball',
          x + sin(t) * 0.19,
          y + 0.096,
          z + cos(t) * 0.19,
          0.123,
          0.079,
          0.27,
          j % 2 ? 0x629537 : 0x94bf38,
          -0.29,
          t,
        );
      }
      const bloom = smooth(0.17, 0.76, g),
        h = y + 0.53 + 0.34 * bloom;
      for (let j = 0; j < 10; j++) {
        const t = (j * tau) / 10,
          r = 0.12 + bloom * 0.25;
        d(
          'ball',
          x + sin(t) * r,
          h,
          z + cos(t) * r,
          0.11 + 0.063 * bloom,
          0.091,
          0.25 + bloom * 0.105,
          j % 2 ? light : c,
          1.27 - bloom * 1.48,
          t,
        );
      }
      d('ball', x, h + 0.079, z, 0.127 + 0.13 * bloom, 0.127, 0.127 + 0.13 * bloom, 0xffcd37);
      if (bloom > 0.01)
        for (let j = 0; j < 23; j++) {
          const r = 0.56 + (0.65 * (j % 7)) / 7,
            u = x + sin(j * 2.4) * r,
            v = z + cos(j * 2.4) * r,
            k = cell(u, v);
          if (land.hole[k] + land.ridge[k] < 0.3)
            flower(
              dynamic,
              u,
              heights[k],
              v,
              bloom * (0.066 + 0.047 * (j % 3)),
              petals[(j + i) % 7],
            );
        }
    }
    dynamic.flush();
  }
  refresh();
  return refresh;
}
