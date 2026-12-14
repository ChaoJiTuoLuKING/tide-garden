import { ecology } from './ecology';
import * as T from 'three';
import { Land, cell } from './land';
import { createSculpture } from './sculpture/createSculpture';
import { random, type Point } from '../config/scene';

export function life(scene: T.Scene, land: Land, heights: Float32Array) {
  const { sin, cos, PI } = Math;
  const flock = createSculpture(scene, 240),
    a = flock.add;
  const rng = random(231);
  const wool = Array.from({ length: 23 }, (_, j) => {
    const u = (2 * (j + 0.5)) / 23 - 1,
      r = Math.sqrt(1 - u * u);
    return [sin(j * 2.4) * r * 0.277, u * 0.226, cos(j * 2.4) * r * 0.216, 0.127 + rng() * 0.043];
  });
  const particles: {
    p: Point;
    start: number;
    color: number;
    angle: number;
    h: number;
    speed: number;
  }[] = [];
  function splash(p: Point, t: number, color: number, count: number) {
    for (let i = 0; i < count; i++)
      particles.push({
        p,
        start: t,
        color,
        angle: rng() * 6.283,
        h: rng() * 0.47 + 0.24,
        speed: rng() * 0.86 + 0.39,
      });
    if (particles.length > 128) particles.splice(0, particles.length - 128);
  }
  const fauna = ecology(land, heights, flock);
  function animate(t: number) {
    flock.reset();
    const { pos, walking, sign, ducklings } = fauna(t);
    if (pos) {
      const [x, z] = pos,
        ground = heights[cell(x, z)],
        y = ground + 0.35 + (walking ? 0.038 * Math.abs(sin(t * 8)) : sin(t * 2.88) * 0.014);
      const dark = 0x403434;
      flock.shade(x, ground, z, 0.56);
      for (const [u, v, w, r] of wool) a('ball', x + u, y + v, z + w, r, r, r, 0xfffbed);
      for (const k of [-1, 1])
        for (const j of [-1, 1])
          a(
            'tube',
            x + k * 0.183 + (walking ? 0.068 * sin(t * 9) * k * j : 0),
            ground + 0.115,
            z + j * 0.136,
            0.051,
            0.235,
            0.051,
            dark,
          );
      const hx = x + sign * 0.311,
        hy = y + 0.028 + (walking ? 0.04 : -0.074 + 0.114 * sin(t * 2)),
        hz = z + 0.196;
      a('ball', hx, hy, hz, 0.176, 0.187, 0.173, dark);
      for (const side of [-1, 1]) {
        a('ball', hx + side * 0.184, hy + 0.069, hz, 0.097, 0.057, 0.064, dark, 0, 0, -side * 0.4);
        a(
          'ball',
          hx + 0.061 * side + sign * 0.035,
          hy + 0.03,
          hz + 0.156,
          0.026,
          0.034,
          0.024,
          0xffffff,
        );
        a('ball', hx + side * 0.074, hy + 0.166, hz - 0.019, 0.105, 0.083, 0.116, 0xfffae8);
      }
      a('ball', hx, hy + 0.183, hz + 0.045, 0.101, 0.089, 0.093, 0xfffbee);
      a('ball', hx - sign * 0.031, hy - 0.155, hz - 0.037, 0.15, 0.048, 0.127, 0xe44a2c);
      a('ball', hx, hy - 0.19, hz + 0.069, 0.055, 0.06, 0.054, 0xffbf21);
    }
    for (let j = 0; j < 3; j++) {
      const angle = t * 0.123 + j * 0.074,
        r = 11.87 + j * 0.24,
        x = cos(angle) * r,
        z = sin(angle) * 10.46 - 1.38;
      for (const side of [-1, 1])
        a(
          'chip',
          x + side * 0.159,
          2.01 + 0.15 * sin(angle * 5) + j * 0.225,
          z,
          0.244,
          0.038,
          0.098,
          0xfffef2,
          0,
          0.39,
          side * (0.36 + sin(t * 5 + j) * 0.41),
        );
    }
    for (let j = particles.length - 1; j >= 0; j--) {
      const {
          p: [x, z],
          start,
          h,
          angle,
          speed,
          color,
        } = particles[j],
        k = (t - start) * 1.68;
      if (k >= 1) {
        particles.splice(j, 1);
        continue;
      }
      const r = (1 - k) * 0.072;
      a(
        'chip',
        x + cos(angle) * speed * k,
        0.04 + heights[cell(x, z)] + 4 * k * (1 - k) * h,
        z + sin(angle) * speed * k,
        r,
        r * 1.25,
        r,
        color,
        k * 6,
        angle,
      );
    }
    flock.flush();
    return ducklings;
  }
  return { animate, splash };
}
