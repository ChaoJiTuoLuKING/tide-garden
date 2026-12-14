import * as T from 'three';
import { createSculpture } from '../features/sculpture/createSculpture';
import { key, rand, SIZE_X, SIZE_Z } from './navigation';
import { lot, center, plain as y, around, site, riverfront } from './town';
import { track, trackAt, type Track } from './littlecity';
import { tree } from './landscape';
import { altitude, line, STEPS } from './basin';
import type { Earth } from './earth';
const { sin, cos, PI } = Math;
export function hamlet(scene: T.Scene, e: Earth) {
  const town = e.town,
    b = createSculpture(scene, 13000),
    a = b.add;
  const moving = createSculpture(scene, 800),
    m = moving.add;
  const pointer = new T.Mesh(
    new T.BoxGeometry(lot - 0.07, 0.038, lot - 0.07),
    new T.MeshBasicMaterial({
      color: 0xffef94,
      transparent: true,
      opacity: 0.53,
      depthWrite: false,
    }),
  );
  pointer.visible = false;
  scene.add(pointer);
  const picking = new T.Raycaster();
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -y);
  const cursor = new T.Vector3(),
    ndc = new T.Vector2();
  function hit(camera: T.Camera, u: number, v: number) {
    ndc.set(u * 2 - 1, 1 - v * 2);
    picking.setFromCamera(ndc, camera);
    if (!picking.ray.intersectPlane(plane, cursor)) {
      pointer.visible = false;
      return -1;
    }
    let k = site(cursor.x, cursor.z);
    let near = Infinity;
    for (const [i, s] of town.map) {
      if (s.type === 'road' || s.type === 'grove') continue;
      const [x, z] = center(i);
      const top = y + (s.type === 'house' ? s.height * 0.94 + 0.52 : s.type === 'mill' ? 2.1 : 1.1);
      const q = picking.ray.intersectBox(
        new T.Box3(new T.Vector3(x - 0.74, y, z - 0.65), new T.Vector3(x + 0.74, top, z + 0.65)),
        cursor,
      );
      if (q && q.distanceTo(picking.ray.origin) < near) {
        k = i;
        near = q.distanceTo(picking.ray.origin);
      }
    }
    pointer.visible = k >= 0;
    if (k >= 0) {
      const [x, z] = center(k);
      const obj = town.map.get(k);
      pointer.position.set(x, y + (obj?.type === 'house' ? obj.height * 0.92 + 0.64 : 0.092), z);
    }
    return k;
  }
  const routes: Track[] = [];
  const wood = 0x76412b,
    pine = 0x4e3227,
    clay = 0xbd6739,
    ivory = 0xffedc5;
  const crossing = line(STEPS, 0);
  function bridge() {
    const n = Math.ceil((riverfront - crossing) / 0.25);
    for (let i = 0; i < n; i++) {
      const u = i / n,
        z = crossing + (riverfront - crossing) * u,
        h = (1 - u) * (altitude(15) + 0.29) + u * (y + 0.071) + 0.17 * sin(u * PI);
      a('box', 0, h, z, 1.27, 0.125, 0.254, i % 3 ? 0xc68347 : 0xe2a45d);
      for (const side of [-1, 1]) {
        if (i % 4 === 0) a('tube', side * 0.57, (h - 0.53) / 2, z, 0.064, h + 1.53, 0.064, wood);
        a('box', side * 0.57, h + 0.409, z, 0.064, 0.069, 0.29, wood);
      }
    }
  }
  function building(k: number, levels: number, mill: boolean) {
    const [x, z] = center(k),
      roof = [0x394e62, 0x465964, 0x34495a, 0xa7482a, 0x486272][Math.floor(rand(74, k) * 5)];
    const wall = [ivory, 0xffd28c, 0xffefce, 0xe9a96d][Math.floor(rand(147, k) * 4)];
    b.shade(x, y, z, 1.56);
    a('box', x, y + 0.12, z, 1.52, 0.24, 1.32, 0x90745b);
    for (let f = 0; f < levels; f++) {
      const floor = y + 0.145 + f * 0.92;
      a('box', x, floor + 0.44, z, 1.36, 0.9, 1.16, f === 0 ? wall : ivory);
      a('box', x, floor + 0.866, z, 1.59, 0.12, 1.36, wood);
      for (const side of [-1, 1]) {
        const front = z + side * 0.596;
        for (const edge of [-1, 1]) {
          a('box', x + 0.645 * edge, floor + 0.45, front, 0.075, 0.937, 0.076, wood);
          a('box', x + edge * 0.425, floor + 0.487, front, 0.284, 0.335, 0.068, pine);
          for (const j of [-1, 1])
            a(
              'box',
              x + edge * 0.425 + j * 0.059,
              floor + 0.493,
              front + 0.042 * side,
              0.09,
              0.241,
              0.02,
              town.paths.has(k) ? 0xffc95c : 0x557282,
            );
        }
        a('box', x, floor + 0.349, front, 0.36, 0.698, 0.061, f ? wood : pine);
        a('box', x + side * 0.695, floor + 0.53, z, 0.054, 0.34, 0.35, wood);
        a('box', x + side * 0.73, floor + 0.53, z, 0.034, 0.265, 0.25, 0xffb047);
        if (f) {
          a('box', x, floor + 0.03, front + side * 0.095, 1.45, 0.082, 0.232, wood);
          a('box', x, floor + 0.306, front + side * 0.197, 1.45, 0.057, 0.05, clay);
          for (let j = -3; j <= 3; j++)
            a('box', x + j * 0.202, floor + 0.16, front + side * 0.19, 0.037, 0.286, 0.04, wood);
        }
      }
    }
    if (!mill) {
      for (const side of [-1, 1]) {
        const px = x + side * 0.764;
        a('taper', px, y + 0.135, z + 0.705, 0.127, 0.24, 0.123, 0xa85e41);
        for (let j = 0; j < 5; j++) {
          a(
            'chip',
            px + 0.086 * cos(j * 1.26),
            y + 0.284,
            z + 0.705 + 0.086 * sin(j * 1.26),
            0.089,
            0.126,
            0.082,
            0x57943c,
          );
          a(
            'chip',
            px + 0.101 * cos(j * 1.26),
            y + 0.401,
            z + 0.705 + 0.101 * sin(j * 1.26),
            0.056,
            0.062,
            0.063,
            side > 0 ? 0xffab25 : 0xff7463,
          );
        }
      }
    }
    const h = y + levels * 0.92 + 0.14;
    for (const side of [-1, 1]) {
      a('box', x, h + 0.168, z + side * 0.389, 1.835, 0.132, 0.976, roof, side * 0.481);
      for (let j = -5; j <= 5; j++)
        a(
          'box',
          x + j * 0.17,
          h + 0.232,
          z + side * 0.389,
          0.036,
          0.038,
          0.966,
          0x667379,
          side * 0.481,
        );
      for (let j = 0; j < 4; j++)
        a('box', x, h + 0.065 + j * 0.087, z, 1.345, 0.092, 0.99 - j * 0.23, wall);
      for (const edge of [-1, 1])
        a(
          'box',
          x + edge * 0.872,
          h + 0.001,
          z + side * 0.814,
          0.262,
          0.087,
          0.094,
          roof,
          0,
          0,
          edge * 0.326,
        );
    }
    a('box', x, h + 0.425, z, 1.95, 0.116, 0.126, roof);
    const shops = around(k).some((i) => town.map.get(i)?.type === 'market');
    if (!mill && shops && town.paths.has(k)) {
      for (let n = -3; n <= 3; n++) {
        const trim = n % 2 === 0 ? 0xe85135 : 0xffe2a7;
        a('box', x + 0.188 * n, y + 0.94, z + 0.789, 0.194, 0.062, 0.425, trim, 0.27);
        a('box', x + 0.188 * n, y + 0.826, z + 0.983, 0.194, 0.126, 0.047, trim);
        a(
          'ball',
          x + 0.164 * n,
          y + 0.339,
          z + 0.928,
          0.097,
          0.086,
          0.093,
          n % 3 === 0 ? 0xf44720 : 0xf9b42c,
        );
      }
      a('box', x, y + 0.195, z + 0.884, 1.292, 0.27, 0.193, wood);
    }
    if (!mill && levels === 3 && town.paths.has(k)) {
      // A connected three-storey residence gains a little watch pavilion.
      a('box', x, h + 0.547, z, 0.766, 0.47, 0.657, ivory);
      for (let j = -1; j <= 1; j++)
        a('box', x + j * 0.223, h + 0.592, z + 0.331, 0.113, 0.246, 0.047, wood);
      for (const j of [-1, 1])
        a('box', x, h + 0.891, z + j * 0.251, 1.28, 0.093, 0.632, 0x305c65, 0.471 * j);
      a('box', x, h + 1.067, z, 1.31, 0.076, 0.082, 0x24474a);
      a('ball', x, h + 1.165, z, 0.097, 0.127, 0.097, 0xffc838);
    }
    if (town.paths.has(k)) {
      a('tube', x + 0.253, y + 0.833, z + 0.78, 0.101, 0.212, 0.101, 0xf13d22);
      a('tube', x + 0.253, y + 0.711, z + 0.78, 0.04, 0.052, 0.04, 0xffcc4e);
    }
    if (mill) {
      a('tube', x, y + 1.65, z + 0.683, 0.139, 0.465, 0.139, wood, PI / 2);
      a('taper', x - 0.69, y + 0.29, z + 0.679, 0.145, 0.45, 0.145, 0xf6b935);
    }
  }
  function market(k: number) {
    const [x, z] = center(k);
    b.shade(x, y, z, 1.48);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        a('tube', x + 0.69 * i, y + 0.55, z + 0.489 * j, 0.045, 1.1, 0.045, wood);
    a('box', x, y + 0.29, z + 0.28, 1.55, 0.54, 0.71, 0xba6630);
    for (let i = -3; i <= 3; i++) {
      const cloth = i % 2 === 0 ? 0xe34230 : 0xffe5a7;
      for (const j of [-1, 1])
        a('box', x + i * 0.255, y + 1.17, z + j * 0.349, 0.26, 0.073, 0.783, cloth, j * 0.39);
      a('box', x + i * 0.255, y + 0.916, z + 0.696, 0.26, 0.194, 0.049, cloth);
      for (let j = 0; j < 3; j++)
        a(
          'chip',
          x + i * 0.19,
          y + 0.611,
          z + 0.12 + j * 0.166,
          0.096,
          0.113,
          0.102,
          [0xf34220, 0xffbe24, 0x80b833][j],
        );
    }
  }
  function rebuild() {
    b.reset();
    bridge();
    routes.length = 0;
    for (let row = 0; row < SIZE_Z; row++)
      for (let col = 0; col < SIZE_X; col++) {
        const k = key(col, 0, row),
          [x, z] = center(k),
          s = town.map.get(k);
        if (!s) {
          if (rand(61, k) < 0.26) {
            tree(b, x, y, z, 0.61 + rand(912, k), k % 9);
            b.shade(x, y, z, 0.85);
          } else
            for (let j = 0; j < 6; j++) {
              const u = x + rand(j, k) * 1.78 - 0.89,
                w = z + rand(56, k, j) * 1.7 - 0.85;
              a(
                'chip',
                u,
                y + 0.046,
                w,
                0.084,
                0.131,
                0.086,
                j === 0 ? 0xffec86 : 0x749832,
                0,
                j,
                0.39,
              );
              if (j % 2 === 0) {
                a('chip', u + 0.073, y + 0.078, w, 0.071, 0.129, 0.052, 0x518536, 0, j, -0.36);
                a(
                  'chip',
                  u - 0.042,
                  y + 0.176,
                  w,
                  0.066,
                  0.061,
                  0.066,
                  k % 3 === 0 ? 0xffbe46 : 0xffefcd,
                );
              }
            }
          continue;
        }
        if (s.type === 'grove') {
          tree(b, x - 0.21, y, z, 1.56, k % 9);
          tree(b, x + 0.52, y, z + 0.42, 0.82, k % 6);
          b.shade(x, y, z, 1.41);
        } else if (s.type === 'road') {
          a('box', x, y + 0.013, z, 1.008, 0.047, 1.008, 0xe4b76e);
          for (const n of around(k)) {
            const t = town.map.get(n);
            if (!t || t.type === 'grove') continue;
            const [u, w] = center(n);
            a(
              'box',
              (x + u) * 0.5,
              y + 0.013,
              (z + w) * 0.5,
              x === u ? 0.963 : 1.33,
              0.049,
              x === u ? 1.33 : 0.963,
              0xe4b76e,
            );
          }
          for (let i = -1; i <= 1; i++)
            a(
              'box',
              x + 0.138 * sin(i + k),
              y + 0.051,
              z + i * 0.292,
              0.485,
              0.035,
              0.22,
              0xf8d99d,
              0,
              0.14 * sin(k + i),
            );
          if (rand(17, k) < 0.24) tree(b, x + 0.82, y, z - 0.857, 0.739, k % 6);
        } else if (s.type === 'market') market(k);
        else building(k, s.type === 'mill' ? 2 : s.height, s.type === 'mill');
      }
    for (const [j, k] of town.homes.entries()) {
      const crosses = j % 4 === 0;
      const path = crosses ? town.paths.get(k)! : town.commutes[j];
      const stops = path.map((n) => {
        const [x, z] = center(n);
        return [x, y + 0.07, z] as [number, number, number];
      });
      const [x, z] = center(k);
      stops.unshift([(x + stops[0][0]) / 2, y + 0.07, (z + stops[0][2]) / 2]);
      if (crosses)
        for (let step = 1; step <= 26; step++) {
          const u = 1 - step / 26;
          stops.push([
            0,
            (1 - u) * (altitude(15) + 0.29) + u * (y + 0.071) + 0.17 * sin(u * PI) + 0.07,
            crossing + (riverfront - crossing) * u,
          ]);
        }
      routes.push(track(stops));
    }
    b.flush();
  }
  const spot = { x: 0, y: 0, z: 0, dx: 0, dz: 0, node: 0 };
  function animate(t: number) {
    moving.reset();
    for (const k of town.mills.slice(0, 28)) {
      const [x, z] = center(k);
      for (let j = 0; j < 4; j++) {
        const angle = t * 1.7 + (PI / 2) * j;
        m(
          'box',
          x + 0.48 * cos(angle),
          y + 1.65 + 0.48 * sin(angle),
          z + 0.934,
          0.966,
          0.078,
          0.072,
          wood,
          0,
          0,
          angle,
        );
        m(
          'box',
          x + 0.591 * cos(angle),
          y + 1.65 + 0.591 * sin(angle),
          z + 0.95,
          0.67,
          0.246,
          0.04,
          ivory,
          0,
          0,
          angle,
        );
      }
      m('ball', x, y + 1.65, z + 1.034, 0.163, 0.163, 0.119, clay);
    }
    for (let i = 0; i < Math.min(50, town.population(e.v.harvest)) && routes.length; i++) {
      const path = routes[i % routes.length],
        d = (rand(i, 5) * path.length * 2 + t * (0.65 + 0.35 * rand(i, 8))) % (path.length * 2);
      const { x, y: h, z, dx, dz } = trackAt(path, Math.min(d, 2 * path.length - d), spot),
        dir = d > path.length ? -1 : 1;
      const lane = 0.094 + rand(924, i) * 0.181,
        u = x + lane * dz * dir,
        w = z - lane * dx * dir,
        step = sin(d * 14),
        ang = Math.atan2(dx * dir, dz * dir);
      for (const side of [-1, 1])
        m(
          'box',
          u + side * 0.049 * dz,
          h + 0.082,
          w - side * 0.049 * dx,
          0.067,
          0.165,
          0.077,
          0x313445,
          side * 0.48 * step,
          ang,
        );
      m(
        'taper',
        u,
        h + 0.244,
        w,
        0.122,
        0.245,
        0.099,
        [0xca3e22, 0x338694, 0xf7a835, 0xffe6bc][i % 4],
        0,
        ang,
      );
      m('ball', u, h + 0.44, w, 0.095, 0.11, 0.106, 0xc57746);
      m('cone', u, h + 0.552, w, 0.215, 0.154, 0.215, 0xffc253, 0, ang);
      if (i % 3 === 0)
        m('tube', u - 0.16 * dx * dir, h + 0.286, w - 0.16 * dz * dir, 0.12, 0.23, 0.12, 0xbd7830);
    }
    for (const k of town.markets.slice(0, 12)) {
      const [x, z] = center(k);
      for (let j = 0; j < Math.min(e.v.harvest, 6); j++)
        m('taper', x - 0.66 + 0.26 * j, y + 0.21, z + 0.802, 0.119, 0.33, 0.125, 0xf3b644);
    }
    moving.flush();
  }
  rebuild();
  return {
    animate,
    rebuild,
    hit,
    hide: () => {
      pointer.visible = false;
    },
  };
}
