import { sandwork, castleAt } from './sand';
import * as T from 'three';
import { Land, cell } from './land';
import { createSculpture } from './sculpture/createSculpture';
import { random, type Point } from '../config/scene';
const { cos, sin, PI } = Math;
export function village(
  scene: T.Scene,
  land: Land,
  heights: Float32Array,
  clock: { value: number },
) {
  const { id, cfg } = land,
    [mx, mz] = cfg.mill,
    [sx, sz] = cfg.spring;
  const foot = land.base[cell(mx, mz)] - 0.07;
  const top = new T.Group();
  top.position.set(mx, foot, mz);
  top.rotation.y = id ? -0.36 : 0.39;
  scene.add(top);
  const town = createSculpture(top, 220),
    a = town.add,
    wood = 0x713f2d,
    roof = 0xd64629,
    ivory = 0xfff6dd;
  const rotor = new T.Group();
  top.add(rotor);
  town.shade(0, 0.092, 0, 1.17);
  if (id === 0) {
    a('taper', 0, 0.85, 0, 0.695, 1.78, 0.695, ivory);
    a('cone', 0, 2.13, 0, 0.81, 0.99, 0.81, roof);
    a('ball', 0, 2.61, 0, 0.091, 0.11, 0.091, 0xffc551);
    a('tube', 0, 0.15, 0, 0.727, 0.23, 0.727, 0xb68359);
    a('tube', 0, 1.73, 0, 0.636, 0.12, 0.636, wood);
    a('box', 0, 0.41, 0.662, 0.38, 0.691, 0.08, wood);
    a('ball', 0, 0.737, 0.623, 0.196, 0.188, 0.073, wood);
    a('ball', 0.091, 0.434, 0.717, 0.038, 0.041, 0.036, 0xffb922);
    for (let j = 0; j < 6; j++) {
      const t = (j * PI) / 3 + 0.5,
        x = sin(t) * 0.59,
        z = cos(t) * 0.59;
      a('box', x, 1.17, z, 0.25, 0.36, 0.08, wood, 0, t);
      a('box', x * 1.07, 1.17, z * 1.07, 0.16, 0.26, 0.06, 0xffca5b, 0, t);
    }
    rotor.position.set(0, 1.85, 0.83);
    const b = createSculpture(rotor, 100),
      s = b.add;
    for (let j = 0; j < 4; j++) {
      const t = (j * PI) / 2;
      s('box', -sin(t) * 0.71, cos(t) * 0.71, 0, 0.062, 1.47, 0.075, wood, 0, 0, t);
      s(
        'box',
        -sin(t) * 0.94 + 0.134 * cos(t),
        cos(t) * 0.94 + 0.134 * sin(t),
        -0.026,
        0.271,
        0.99,
        0.042,
        ivory,
        0,
        0,
        t,
      );
      for (let k = 0; k < 6; k++)
        s(
          'box',
          -sin(t) * (0.51 + k * 0.177) + 0.14 * cos(t),
          cos(t) * (0.51 + k * 0.177) + 0.14 * sin(t),
          0.003,
          0.289,
          0.027,
          0.018,
          0xbc7a45,
          0,
          0,
          t,
        );
    }
    s('tube', 0, 0, 0.062, 0.175, 0.18, 0.175, roof, PI / 2);
    s('tube', 0, 0, 0.17, 0.092, 0.045, 0.092, 0xffcf57, PI / 2);
    b.flush();
  } else if (id === 1) {
    a('box', 0, 0.25, 0, 1.8, 0.38, 1.72, wood);
    for (let i = 0; i < 2; i++) {
      const y = 0.4 + i * 1.1,
        r = 1 - i * 0.29;
      a('box', 0, y + 0.35, 0, 1.36 * r, 0.79, 1.36 * r, ivory);
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          a('tube', x * 0.69 * r, y + 0.42, z * 0.69 * r, 0.074, 0.92, 0.074, 0xbe3523);
          a('ball', x * 0.802 * r, y + 0.48, z * 0.77 * r, 0.109, 0.169, 0.109, 0xff583b);
        }
      for (let k = -2; k <= 2; k++)
        a('box', k * 0.17 * r, y + 0.31, 0.678 * r, 0.13, 0.61, 0.055, k % 2 ? 0xffba53 : wood);
      for (let k = 0; k < 5; k++)
        a(
          'box',
          0,
          y + 0.81 + 0.105 * k,
          0,
          (2.25 - 0.36 * k) * r,
          0.14,
          (2.25 - 0.36 * k) * r,
          k === 0 ? 0xb8312b : 0x344961,
        );
    }
    a('cone', 0, 3, 0, 0.114, 0.654, 0.114, 0xffb137);
  } else {
    for (let j = 0; j < 6; j++) {
      const r = 0.735 - 0.059 * j;
      a('tube', 0, 0.205 + j * 0.429, 0, r, 0.442, r, j % 2 ? 0xe64a32 : ivory);
    }
    a('tube', 0, 2.62, 0, 0.648, 0.112, 0.648, 0x32405a);
    a('tube', 0, 2.97, 0, 0.371, 0.58, 0.371, 0xffdc67);
    for (let j = 0; j < 10; j++) {
      const t = j * 0.628;
      a('tube', 0.58 * sin(t), 2.788, 0.58 * cos(t), 0.023, 0.32, 0.023, 0x283954);
      if (j % 2 === 0) a('tube', 0.365 * sin(t), 2.97, 0.365 * cos(t), 0.028, 0.66, 0.028, wood);
    }
    a('cone', 0, 3.412, 0, 0.594, 0.49, 0.594, 0x384261);
    a('box', 0, 0.48, 0.71, 0.38, 0.82, 0.073, wood);
    for (let j = 0; j < 2; j++)
      a('tube', 0, 1.39 + j * 0.86, 0.59 - j * 0.12, 0.135, 0.068, 0.135, 0x32405a, PI / 2);
    const lamp = new T.PointLight(0xff9b33, 5, 4);
    lamp.position.set(0, 3.04, 0.63);
    top.add(lamp);
  }
  town.flush();
  const castles = createSculpture(scene, 1800);
  function castle(p: Point, seed: number, color: number) {
    castleAt(
      castles,
      p,
      Math.max(0.33, land.base[cell(...p)]) + 0.006,
      sin(seed * 13) * 0.36,
      color,
    );
  }
  function updateSand() {
    castles.reset();
    for (const {
      p: [x, z],
      yaw,
    } of land.merlons) {
      const i = cell(x, z);
      if (
        land.level[i] === 0 ||
        land.ridge[i] < 0.55 ||
        land.items.some((o) => o.mode === 'gate' && Math.hypot(o.p[0] - x, o.p[1] - z) < 0.78)
      )
        continue;
      const y = land.water.bed[i] + 0.039;
      castles.add('box', x, y, z, 0.244, 0.195, 0.2, 0xffda94, 0, yaw);
    }
    land.items.forEach((o, i) => {
      if (o.mode === 'castle') castle(o.p, i + 1, o.color);
      else sandwork(castles, land, o);
    });
    castles.flush();
  }
  updateSand();
  const effects = createSculpture(scene, 240);
  const boat = new T.Group();
  scene.add(boat);
  const skiff = createSculpture(boat, 40),
    s = skiff.add;
  s('ball', 0, 0.057, 0, 0.76, 0.216, 0.32, 0xb35830);
  s('ball', 0, 0.138, 0, 0.81, 0.136, 0.346, ivory);
  s('ball', 0, 0.19, 0, 0.69, 0.13, 0.272, 0x945133);
  s('tube', 0, 1, 0, 0.024, 1.77, 0.024, wood);
  for (const sign of [-1, 1]) {
    const sail = new T.BufferGeometry();
    sail.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          0.051 * sign,
          0.391,
          0,
          0.69 * sign,
          0.391,
          0,
          0.051 * sign,
          sign === 1 ? 1.51 : 1.803,
          0,
          0.27 * sign,
          0.829,
          0.145,
        ],
        3,
      ),
    );
    sail.setIndex([0, 1, 3, 3, 1, 2, 0, 3, 2]);
    sail.computeVertexNormals();
    boat.add(
      new T.Mesh(
        sail,
        new T.MeshBasicMaterial({ color: sign === 1 ? 0xff764b : 0xfffdea, side: T.DoubleSide }),
      ),
    );
  }
  s('disk', 0, 0, 0, 0.99, 1, 0.46, 0x124b69);
  skiff.flush();
  function animate(time: number) {
    rotor.rotation.z = 0.63 - time * 0.365;
    boat.position.set(
      12.16 + 0.19 * cos(0.23 * time),
      0.047 + 0.037 * sin(time * 2.1),
      -2.96 + 1.31 * sin(0.146 * time),
    );
    boat.rotation.set(0.052 * cos(time), -0.6 + 0.21 * sin(time * 0.19), sin(time * 1.4) * 0.058);
    const b = effects.add,
      rng = random(64);
    effects.reset();
    for (const [i, [x, z]] of cfg.buds.entries()) {
      const y = heights[cell(x, z)],
        open = land.open(i);
      for (let j = 0; j < 9; j++) {
        const t = (time * 0.45 + j / 9) % 1,
          r = sin(t * PI) * 0.049,
          angle = time + j * 2.4;
        b(
          'chip',
          x + cos(angle) * (0.39 + 0.25 * t),
          y + 0.36 + t * 0.82,
          z + sin(angle) * (0.39 + 0.25 * t),
          r * 0.8,
          r * 1.8,
          r * 0.8,
          0xfff69a,
        );
      }
      if (open)
        for (const side of [-1, 1]) {
          const t = time * 1.41 + i * 4;
          b(
            'ball',
            x + cos(t) * 0.66 + side * 0.071,
            y + 1.3 + sin(t * 3) * 0.21,
            z + sin(t) * 0.63,
            0.114,
            0.029,
            0.087,
            [0xf65d27, 0xffffff, 0x8675ff][i],
            0,
            0,
            side * sin(time * 16),
          );
        }
    }
    for (let j = 0; j < 33; j++) {
      const t = (time * 0.104 + rng()) % 1,
        r = 0.018 + rng() * 0.035;
      b(
        'chip',
        rng() * 17 - 8.5 + t,
        3.6 - t * 3.4,
        rng() * 10 - 5 + sin(5 * t),
        r * 0.74,
        r * 0.34,
        r,
        id === 1 ? 0xffbfc7 : 0xffed9b,
        t * 13,
        j,
        t * 9,
      );
    }
    effects.flush();
  }
  return { animate, updateSand };
}
