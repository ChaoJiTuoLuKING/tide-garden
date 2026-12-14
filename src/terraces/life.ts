import * as T from 'three';
import { createSculpture } from '../features/sculpture/createSculpture';
import { random } from '../config/scene';
import { at, line, footpath, altitude, Valley, type Plot } from './basin';
import { track, trackAt, sweep, SHEAVES, type Track } from './littlecity';
import type { Earth } from './earth';
import type { Climate } from './paddies';

export function life(scene: T.Scene, v: Valley, c: Climate, tex: T.DataTexture, earth: Earth) {
  const rng = random(771),
    verts: number[] = [],
    info: number[] = [],
    cells: number[] = [];
  // Seed tufts in staggered rows. Cut and growth fractions come from the same
  // texture as the wet soil below, so exposing the bed never leaves ghost stems.
  for (const p of v.fields) {
    for (let x = p.left + 0.21; x < p.right - 0.15; x += 0.192) {
      const begin = line(p.row, x) + 0.29,
        end = line(p.row + 1, x) - 0.2;
      for (let z = begin + 0.11 * rng(); z < end; z += 0.19) {
        const cell = earth.cell(p.id, x, z);
        for (let k = -1; k <= 1; k++) {
          cells.push(cell);
          const h = 0.33 + rng() * 0.118,
            u = x + rng() * 0.046;
          verts.push(
            u - 0.027,
            p.y,
            z,
            u + 0.027,
            p.y,
            z,
            u + 0.08 * k,
            p.y + h,
            z + 0.08 * Math.sin(x + z + k),
          );
          for (let j = 0; j < 3; j++)
            info.push(p.id, (x - p.left) / (p.right - p.left), j === 2 ? h : 0);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute('plant', new T.Float32BufferAttribute(info, 3));
  const clear = new T.BufferAttribute(new Float32Array(cells.length * 3), 1);
  geo.setAttribute('cultivated', clear);
  function replant() {
    for (let i = 0; i < cells.length; i++)
      clear.array.fill(Math.abs(earth.bed[cells[i]]) < 0.015 ? 1 : 0, i * 3, i * 3 + 3);
    clear.needsUpdate = true;
  }
  replant();
  const rice = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { ...c, states: { value: tex } },
      vertexShader: `attribute float cultivated;attribute vec3 plant;uniform sampler2D states;uniform float time;
 varying vec3 tint;
 void main(){
 vec4 field=texture2D(states,vec2((plant.x+.5)/64.,.5));
 float growth=cultivated*field.y*step(field.z,plant.y);
 vec3 p=position;
 float wind=sin(time*2.4+p.x*1.88+p.z*2.45);
 p.y-=plant.z*(1.-growth);
 p.x+=plant.z*(wind*.085+.112);
 tint=mix(vec3(.173,.494,.025),vec3(.62,.78,.068),growth);
 tint=mix(tint,vec3(1.,.585,.042),smoothstep(.72,1.,growth));
 tint*=.29+plant.z*(2.4+.36*wind);
 gl_Position=growth>.0?projectionMatrix*modelViewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
 }`,
      fragmentShader: `varying vec3 tint;
 void main(){gl_FragColor=vec4(tint,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(rice);
  const cuts = new Float32Array(64);
  const actors = createSculpture(scene, 140),
    a = actors.add;
  const where = { x: 0, y: 0, z: 0, dx: 0, dz: 0, node: 0 };
  function person(t: Track, s: number, dir: number, shirt: number, working = false) {
    const { x, y, z, dx, dz } = trackAt(t, s, where);
    const stride = Math.sin(s * 22) * 0.058,
      tilt = Math.abs(stride) * 0.31;
    const ang = Math.atan2(dx * dir, dz * dir);
    for (const k of [-1, 1]) {
      a(
        'box',
        x + dz * k * 0.045,
        y + 0.079,
        z - dx * k * 0.045,
        0.065,
        0.164,
        0.07,
        0x382d33,
        k * stride * 6,
        ang,
      );
      a(
        'ball',
        x + dz * k * 0.108,
        y + 0.26 + tilt,
        z - dx * k * 0.108,
        0.042,
        0.092,
        0.049,
        shirt,
        -k * stride * 7,
        ang,
      );
    }
    a('taper', x, y + 0.248 + tilt, z, 0.112, 0.22, 0.095, shirt, working ? 0.34 : 0, ang);
    a(
      'ball',
      x + dx * dir * 0.032,
      y + 0.423 + tilt,
      z + dz * dir * 0.032,
      0.095,
      0.101,
      0.091,
      0xd18657,
    );
    a(
      'cone',
      x + dx * dir * 0.039,
      y + 0.536 + tilt,
      z + dz * dir * 0.039,
      0.203,
      0.143,
      0.203,
      0xe6ad43,
      0.12,
      ang,
    );
    a(
      'tube',
      x + dx * dir * 0.039,
      y + 0.47 + tilt,
      z + dz * dir * 0.039,
      0.196,
      0.017,
      0.196,
      0xffcf69,
      0.12,
      ang,
    );
    if (!working)
      a(
        'taper',
        x - dx * dir * 0.122,
        y + 0.255 + tilt,
        z - dz * dir * 0.122,
        0.094,
        0.18,
        0.09,
        0xb36c30,
      );
    actors.shade(x, y, z, 0.245);
  }
  const paths = Array.from({ length: 5 }, (_, i) =>
    track(
      Array.from({ length: 148 }, (_, j) => {
        const x = i * 11 - 27 + j * 0.065;
        return [x, altitude(0) + 0.47, line(0, x) - 1.07];
      }),
    ),
  );
  const pathsOnBanks = v.fields.filter(footpath);
  const walkers = pathsOnBanks.map((p) =>
    track(
      Array.from({ length: 32 }, (_, i) => {
        const w = 0.18 + (0.64 * i) / 31;
        return [p.left + 0.034 * Math.sin(6.28 * w), p.y + 0.307, at(p, p.left, w)];
      }),
    ),
  );
  type Job = { p: Plot; path: Track; elapsed: number; rows: number };
  let job: Job | undefined;
  function begin(p: Plot, elapsed = 0) {
    v.job = [p.id, elapsed];
    job = {
      p,
      elapsed,
      rows: 0,
      path: track(
        Array.from({ length: 221 }, (_, i) => {
          const x = p.left + 0.21 + ((p.right - p.left - 0.42) * i) / 220;
          const z = at(p, x, 0.54);
          return [x, p.y + earth.bed[earth.cell(p.id, x, z)], z];
        }),
      ),
    };
  }
  function restore() {
    job = undefined;
    cuts.fill(0);
    if (v.job) begin(v.fields[v.job[0]], v.job[1]);
  }
  restore();
  function update(dt: number) {
    actors.reset();
    paths.forEach((t, i) => {
      const d = (c.time.value * 0.65 + i * 11.78 + 4) % (2 * t.length);
      person(
        t,
        Math.min(d, 2 * t.length - d),
        d < t.length ? 1 : -1,
        [0xd84725, 0x1e689b, 0xefad33][i % 3],
      );
    });
    walkers.forEach((t, i) => {
      const bank = earth.tiles[pathsOnBanks[i].id - 1];
      for (let j = bank.start + bank.nx - 1; j < bank.end; j += bank.nx)
        if (Math.abs(earth.side[j] - 0.307) > 0.001) return;
      const span = t.length + 1.3;
      const d = (c.time.value * 0.49 + i * 3.36) % (2 * span);
      person(
        t,
        Math.min(t.length, d, 2 * span - d),
        d < span ? 1 : -1,
        [0xb33422, 0x244d87, 0xef7524][i % 3],
      );
    });
    let done = false;
    if (job) {
      const { p, path } = job;
      const duration = path.length / 1.95;
      if (p.depth <= 0.115) job.elapsed += dt;
      if (v.job) v.job[1] = job.elapsed;
      const count = Math.ceil(path.length / 0.18);
      const { rows, edge } = sweep(job.elapsed, 0, duration, count, job.rows, true);
      job.rows = rows;
      const s = Math.min(1, job.elapsed / duration) * path.length;
      const pos = trackAt(path, edge * path.length, where);
      cuts[p.id] = rows === count ? 1 : (pos.x - p.left) / (p.right - p.left);
      person(path, s, 1, 0xce4336, true);
      for (let i = 0; i < Math.floor(edge * SHEAVES); i++) {
        const x = p.left + 0.6 + ((p.right - p.left - 1.2) * (i + 0.45)) / SHEAVES,
          z = at(p, x, 0.67);
        if (Math.abs(earth.bed[earth.cell(p.id, x, z)]) > 0.02) continue;
        a('cone', x, p.y + 0.22, z, 0.178, 0.44, 0.17, 0xe2a337);
        a('tube', x, p.y + 0.16, z, 0.122, 0.04, 0.122, 0x874220);
      }
      if (job.elapsed >= duration + 0.52) {
        v.job = undefined;
        v.harvest += SHEAVES;
        p.rice = 0;
        cuts[p.id] = 0;
        job = undefined;
        done = true;
      }
    }
    actors.flush();
    return done;
  }
  return { replant, update, cuts, begin, current: () => job?.p, restore };
}
