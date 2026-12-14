import * as T from 'three';
import { cell, type Land } from './land';
import { current, summitSpray } from './discovery';
import { createSculpture } from './sculpture/createSculpture';
import { harvest } from './harvest';
import { voyage } from './voyage';
import { type Point, smooth } from '../config/scene';
const { PI, cos, sin } = Math;
export function surprises(
  scene: T.Scene,
  land: Land,
  heights: Float32Array,
  mark: (i: number) => void,
  note: (f: number, d?: number, delay?: number) => void,
  splash: (p: Point, t: number, c: number, n: number) => void,
) {
  const b = createSculpture(scene, 1100),
    a = b.add;
  const crops = harvest(land, heights, b, mark),
    boat = voyage(land, heights, b, mark, splash);
  const spray = summitSpray(land),
    [x, z] = land.cfg.wheel;
  const geo = new T.RingGeometry(1.46, 2.07, 72, 8, 0, PI);
  const colors = [],
    gradient = [0xb08cff, 0x709eff, 0x4edffc, 0x65ee92, 0xffed62, 0xffad46, 0xff6552];
  for (let i = 0; i < 9; i++)
    for (let j = 0; j <= 72; j++)
      colors.push(
        ...new T.Color(gradient[Math.max(0, Math.min(6, i - 1))]).toArray(),
        i === 0 || i === 8 ? 0 : 1,
      );
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  const bow = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    }),
  );
  bow.visible = false;
  bow.rotation.x = -0.32;
  scene.add(bow);
  let turn = 0,
    speed = 0,
    beat = 0,
    rainbow = 0,
    mist = 0;
  function reset() {
    turn = speed = beat = rainbow = mist = 0;
    bow.visible = false;
    boat.reset();
    crops.reset();
  }
  function wheel(dt: number, t: number) {
    const flux = current(land);
    const target = Math.abs(flux) < 0.00065 ? 0 : T.MathUtils.clamp(flux * 228, -3.6, 3.6);
    speed += (target - speed) * (1 - Math.exp(-dt * 3.3));
    turn += speed * dt;
    beat += Math.abs(speed) * dt;
    if (Math.abs(speed) > 0.33) mark(1);
    if (beat > PI) {
      beat -= PI;
      note(Math.abs(turn) % (PI * 2) > PI ? 988 : 740, 0.48);
    }
    const h = 1.015;
    for (const side of [-1, 1]) {
      const v = z + side * 0.563;
      for (const j of [-1, 1]) {
        a('box', x + j * 0.28, h - 0.183, v, 0.112, 1.02, 0.13, 0x995129, 0, 0, j * 0.69);
        a('rock', x + j * 0.53, 0.611, v, 0.24, 0.23, 0.19, 0x978573);
      }
      a('box', x, h + 0.076, v, 0.39, 0.146, 0.16, 0x743f25);
      a('tube', x, h, v + 0.118 * side, 0.078, 0.08, 0.078, 0xffbd45, PI / 2);
      for (let j = 0; j < 16; j++) {
        const theta = turn + (j * PI) / 8,
          r = 0.64;
        a(
          'box',
          x + r * cos(theta),
          h + r * sin(theta),
          z + side * 0.279,
          0.112,
          0.259,
          0.088,
          0x8c4825,
          0,
          0,
          theta,
        );
        if (j % 2) continue;
        a(
          'box',
          x + 0.362 * cos(theta),
          h + 0.362 * sin(theta),
          z + side * 0.29,
          0.651,
          0.083,
          0.082,
          0xdb8744,
          0,
          0,
          theta,
        );
        a(
          'ball',
          x + 0.63 * cos(theta),
          h + 0.63 * sin(theta),
          z + side * 0.351,
          0.034,
          0.034,
          0.026,
          0xffcb63,
        );
        if (side > 0)
          a(
            'box',
            x + 0.733 * cos(theta),
            h + 0.733 * sin(theta),
            z,
            0.204,
            0.083,
            0.787,
            0xe49752,
            0,
            0,
            theta,
          );
      }
    }
    a('tube', x, h, z, 0.122, 1.4, 0.122, 0x733924, PI / 2);
    for (const side of [-1, 1])
      a('tube', x, h, z + 0.316 * side, 0.168, 0.119, 0.168, 0xe99a43, PI / 2);
    if (Math.abs(speed) > 0.24)
      for (let j = 0; j < 10; j++) {
        const u = (t * 1.9 + j * 0.373) % 1;
        a(
          'chip',
          x + Math.sign(speed) * (0.29 + 0.4 * u),
          heights[cell(x, z)] + 0.26 * sin(u * PI),
          z + 0.263 * sin(j * 7),
          0.032,
          0.046,
          0.032,
          0xecffff,
        );
      }
  }
  function shells(t: number) {
    land.cfg.shells.forEach(([u, v], j) => {
      const k = cell(u, v),
        y = land.water.bed[k] + 0.096;
      const g = smooth(0.05, 0.89, land.growth[k]);
      if (g > 0.8) mark(7);
      const edge = j ? 0x7575d9 : 0xf27762,
        rib = j ? 0xc4acff : 0xffac88;
      b.shade(u, y - 0.09, v, 0.56);
      const hinge = v - 0.36;
      for (let m = -4; m <= 4; m++) {
        const r = m * 0.202,
          w = 0.424 - 0.006 * m * m;
        const l = w * cos(r),
          X = u + sin(r) * w;
        a('ball', X, y, hinge + l, 0.123, 0.116, w, edge, 0, r);
        a('ball', X, y + 0.054, hinge + l, 0.105, 0.095, w * 0.96, 0xffead1, 0, r);
        const tilt = 1.37 * g + 0.091;
        const Y = y + 0.096 + sin(tilt) * l,
          Z = hinge + cos(tilt) * l;
        const yaw = Math.atan2(sin(r), cos(r) * cos(tilt)),
          pitch = -Math.asin(sin(tilt) * cos(r));
        a('ball', X, Y, Z, 0.127, 0.111, w, m % 2 ? edge : rib, pitch, yaw);
        a(
          'ball',
          X,
          Y - 0.069 * cos(tilt),
          Z + 0.069 * sin(tilt),
          0.109,
          0.061,
          w * 0.9,
          0xffe0d9,
          pitch,
          yaw,
        );
      }
      if (g > 0.04) {
        const h = y + 0.136 + 0.194 * g;
        a('ball', u, h, v + 0.14, 0.21 * g, 0.21 * g, 0.21 * g, 0xdcffff);
        a(
          'ball',
          u - 0.074 * g,
          h + 0.151 * g,
          v + 0.244 * g,
          0.058 * g,
          0.058 * g,
          0.058 * g,
          0xffffff,
        );
        for (let m = 0; m < 5; m++) {
          const q = (t * 0.61 + m * 0.2) % 1,
            r = 0.053 * sin(q * PI) * g;
          a(
            'chip',
            u + 0.4 * sin(m * 7.45 + q * 0.86),
            h + 0.93 * q,
            v + 0.19 + 0.25 * cos(m * 8),
            r,
            r * 1.74,
            r,
            0xfffeea,
          );
        }
      }
    });
  }
  function animate(dt: number, t: number, ducks: boolean) {
    b.reset();
    if (ducks) mark(3);
    wheel(dt, t);
    shells(t);
    crops.animate(dt, t);
    boat.animate(dt, t);

    land.cfg.buds.forEach(([u, v], j) => {
      if (!land.open(j)) return;

      mark(0);
      for (let n = 0; n < 2; n++) {
        const phase = t * (1.2 + n * 0.5) + j + PI * n,
          X = u + 0.74 * cos(phase),
          Y = heights[cell(u, v)] + 1.29 + 0.23 * sin(phase * 2.5),
          Z = v + 0.6 * sin(phase);
        const flap = 0.73 + 0.65 * sin(21 * t + n);
        a('ball', X, Y, Z, 0.026, 0.028, 0.105, 0x503334, 0, -phase);
        for (const s of [-1, 1]) {
          const dx = s * 0.096 * cos(flap);
          a(
            'ball',
            X + dx * cos(phase),
            Y + 0.096 * sin(flap),
            Z + dx * sin(phase),
            0.112,
            0.02,
            0.105,
            n ? 0xffb112 : 0x45caff,
            0,
            -phase,
            s * flap,
          );
          a(
            'chip',
            X + dx * cos(phase) + 0.092 * sin(phase),
            Y + 0.071 * sin(flap),
            Z + dx * sin(phase) - 0.092 * cos(phase),
            0.082,
            0.021,
            0.066,
            n ? 0xff6322 : 0x526ddd,
            0,
            -phase,
            s * flap,
          );
        }
      }
    });
    const hit = spray();
    if (hit) {
      // Keep the arc just in front of the spray. Filter small shifts in the
      // current as parallel cells exchange water at the lip.
      const approach = rainbow === 0 ? 1 : 1 - Math.exp(-5 * dt);
      bow.position.x += (hit[0] - bow.position.x) * approach;
      bow.position.z += (hit[1] + 0.93 - bow.position.z) * approach;
      bow.position.y = 2.87;
      mist = 0.13;
    } else mist = Math.max(0, mist - dt);
    const previous = rainbow;
    rainbow = T.MathUtils.clamp(rainbow + dt * (mist > 0 ? 1.46 : -1.72), 0, 1);
    if (previous < 0.24 && rainbow >= 0.24) mark(6);
    bow.material.opacity = 0.83 * smooth(0, 1, rainbow);
    bow.visible = rainbow > 0;
    if (bow.visible)
      for (let j = 0; j < 24; j++) {
        const f = j * 2.399 + t * 0.2,
          r = 1.8 + 0.38 * sin(j * 5.1),
          s = 0.05 * rainbow * Math.max(0, sin(t * 3 + j));
        if (s > 0.001)
          a(
            'chip',
            bow.position.x + r * cos(f),
            bow.position.y + 0.06 + r * Math.abs(sin(f)) * cos(bow.rotation.x),
            bow.position.z + r * Math.abs(sin(f)) * sin(bow.rotation.x),
            s,
            s * 1.59,
            s,
            0xfffee1,
          );
      }
    b.flush();
  }
  return { animate, reset, crops };
}
