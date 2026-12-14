import * as T from 'three';
import { createSculpture } from '../features/sculpture/createSculpture';
import { sandAt, castleAt } from '../features/sand';
import { Earth } from './earth';
import { line } from './basin';

export function works(scene: T.Scene, earth: Earth) {
  const batch = createSculpture(scene, 4800);
  const life = createSculpture(scene, 210),
    a = life.add;
  const ponds: number[] = [];
  function rebuild() {
    batch.reset();
    for (const o of earth.items) {
      const [x, z] = o.p,
        p = earth.tiles[o.id].p;
      const bed = earth.bed[earth.cell(o.id, x, z)];
      if (o.mode === 'castle') {
        batch.add('tube', x, p.y - 0.4, z, 1.104, 1.46, 1.104, 0xcb8d56);
        castleAt(batch, o.p, p.y + 0.316, o.yaw, o.color);
      } else {
        const y =
          p.y +
          (o.mode === 'gate'
            ? 0.211
            : o.mode === 'bridge'
              ? 0.34
              : o.mode === 'flag'
                ? Math.max(bed, 0.19)
                : 0.309);
        if (o.mode === 'tower' || o.mode === 'keep')
          batch.add(
            o.mode === 'tower' ? 'tube' : 'box',
            x,
            p.y - 0.417,
            z,
            o.mode === 'tower' ? 0.42 : 0.76,
            1.451,
            o.mode === 'tower' ? 0.42 : 0.76,
            0xbc8045,
          );
        if (o.mode === 'bridge' || o.mode === 'gate')
          for (const side of [-1, 1]) {
            const l = side * (o.mode === 'bridge' ? 0.915 : 0.61);
            for (const d of [-1, 1]) {
              const a = d * (o.mode === 'bridge' ? 0.31 : 0.135);
              batch.add(
                'tube',
                x + l * Math.cos(o.yaw) + a * Math.sin(o.yaw),
                p.y - 0.454,
                z + a * Math.cos(o.yaw) - l * Math.sin(o.yaw),
                0.057,
                1.66,
                0.057,
                0x7f4b30,
              );
            }
          }
        sandAt(batch, o, y, y);
      }
    }
    ponds.length = 0;
    for (const t of earth.tiles) {
      for (let i = t.start; i < t.end; i++) {
        if (earth.bed[i] > -0.183) continue;
        const x = earth.x[i],
          z = earth.z[i];
        if (
          ponds.length < 32 &&
          !ponds.some((j) => Math.hypot(earth.x[j] - x, earth.z[j] - z) < 1.1)
        )
          ponds.push(i);
      }
    }
    batch.flush();
  }
  const buds = [
    [-7, 4],
    [4, 7],
    [-2, 11],
  ].map(([x, r]) => {
    const p = earth.v.rows[r].find((p) => x > p.left && x < p.right)!;
    const i = earth.index(p.id, x, 1);
    return { x: earth.x[i], z: line(r + 1, earth.x[i]), i };
  });
  function animate(t: number, quest: boolean) {
    life.reset();
    let open = 0;
    if (quest)
      for (const { x, z, i } of buds) {
        const bloom = earth.falls[i] > 0.0002;
        if (bloom) open++;
        const y = earth.floor[i] + Math.max(0.265, earth.lip[i], earth.bed[i] + earth.water[i]);
        a('tube', x, y - 0.04, z, 0.035, 0.81, 0.035, 0x517924);
        for (let j = 0; j < 6; j++) {
          const th = j * 1.047 + t * 0.21,
            d = bloom ? 0.19 : 0.089;
          a(
            'ball',
            x + Math.cos(th) * d,
            y + 0.41,
            z + Math.sin(th) * d,
            0.139,
            bloom ? 0.076 : 0.191,
            0.139,
            bloom ? 0xff6680 : 0xffab69,
          );
        }
        a('ball', x, y + 0.465, z, 0.119, 0.095, 0.119, 0xffdd3c);
      }
    ponds.forEach((i, k) => {
      if (earth.water[i] < 0.092) return;
      const x = earth.x[i],
        z = earth.z[i],
        y = earth.floor[i] + earth.bed[i] + earth.water[i] + 0.009;
      if (k % 4 === 0) {
        const yaw = t * 0.69 + k,
          dx = 0.155 * Math.sin(yaw),
          dz = 0.155 * Math.cos(yaw);
        a('ball', x, y + 0.075, z, 0.142, 0.119, 0.21, 0xfff7de, 0, yaw);
        a('ball', x + dx, y + 0.228, z + dz, 0.11, 0.115, 0.11, 0xffdc65);
        a('ball', x + 1.7 * dx, y + 0.215, z + 1.7 * dz, 0.056, 0.034, 0.094, 0xf68d27, 0, yaw);
        for (const d of [-1, 1])
          a(
            'ball',
            x + 1.38 * dx + d * dz * 0.44,
            y + 0.257,
            z + 1.38 * dz - d * dx * 0.44,
            0.016,
            0.021,
            0.016,
            0x392633,
          );
      } else {
        a('tube', x, y, z, 0.163, 0.015, 0.14, 0x61a74f);
        for (let j = 0; j < 5; j++)
          a(
            'ball',
            x + 0.051 * Math.cos(j * 1.257),
            y + 0.056,
            z + 0.051 * Math.sin(j * 1.257),
            0.043,
            0.069,
            0.042,
            0xff99ae,
          );
      }
    });
    life.flush();
    return open;
  }
  rebuild();
  return { rebuild, animate };
}
