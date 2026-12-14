import type { Batch } from './sculpture/createSculpture';
import { flags, type Point } from '../config/scene';
import { cell, Land } from './land';

export function sandwork(b: Batch, land: Land, o: Land['items'][number]) {
  const i = cell(...o.p);
  sandAt(b, o, land.base[i], land.water.bed[i]);
}
export function sandAt(b: Batch, o: Land['items'][number], y: number, bed: number) {
  const {
    mode,
    p: [x, z],
    yaw,
    open,
  } = o;
  if (mode === 'castle' || mode === 'tree' || mode === 'spring') return;
  const cream = 0xffdf9e,
    sand = 0xe6ac62,
    oak = 0x915634,
    beam = 0x693b26;
  const ca = Math.cos(yaw),
    sa = Math.sin(yaw);
  function part(
    k: Parameters<Batch['add']>[0],
    u: number,
    h: number,
    v: number,
    w: number,
    l: number,
    d: number,
    c: number,
    turn = 0,
    tilt = 0,
  ) {
    b.add(k, x + ca * u + sa * v, y + h, z + ca * v - sa * u, w, l, d, c, 0, yaw + turn, tilt);
  }
  function pennant(h: number) {
    part('tube', 0, h + 0.3, 0, 0.024, 0.78, 0.024, beam);
    for (let j = 0; j < 9; j++)
      part(
        'box',
        0.029 + j * 0.047,
        h + 0.53 + 0.036 * Math.sin(j * 0.62),
        0.025 * Math.sin(j),
        0.057,
        0.253 - 0.023 * j,
        0.026,
        flags[o.color],
      );
    part('ball', 0, h + 0.711, 0, 0.047, 0.048, 0.047, 0xffb838);
  }
  if (mode === 'flag') {
    pennant(Math.max(0, bed - y) + 0.18);
    part('tube', 0, 0.14, 0, 0.028, 0.68, 0.028, oak);
    return;
  }
  if (mode === 'tower' || mode === 'keep') {
    const sq = mode === 'keep',
      r = sq ? 0.7 : 0.395,
      h = Math.max(sq ? 1.48 : 1.18, bed - y + 0.8);
    b.shade(x, y, z, 0.74);
    part(sq ? 'box' : 'taper', 0, h * 0.5 - 0.075, 0, r, h + 0.18, r, sand);
    part(sq ? 'box' : 'tube', 0, h, 0, r * 1.035, 0.158, r * 1.035, cream);
    part(sq ? 'box' : 'tube', 0, 0.076, 0, r * 1.11, 0.23, r * 1.11, 0xf3c47d);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2,
        d = sq ? 0.349 : 0.329;
      part('box', Math.sin(a) * d, h * 0.69, Math.cos(a) * d, 0.091, 0.232, 0.044, 0x78412e, a);
      if (sq)
        for (let j = -1; j <= 1; j++)
          part(
            'box',
            Math.sin(a) * 0.282 + Math.cos(a) * 0.283 * j,
            h + 0.15,
            Math.cos(a) * 0.282 - Math.sin(a) * 0.283 * j,
            0.144,
            0.178,
            0.139,
            cream,
            a,
          );
    }
    if (!sq)
      for (let i = 0; i < 9; i++)
        part(
          'box',
          Math.sin(i * 0.698) * 0.321,
          h + 0.154,
          Math.cos(i * 0.698) * 0.321,
          0.129,
          0.184,
          0.152,
          cream,
          i * 0.698,
        );
    pennant(h + 0.04);
  } else if (mode === 'bridge') {
    for (let k = -6; k <= 6; k++) {
      const h = 0.195 - 0.0037 * k * k;
      part('box', 0.156 * k, h, 0, 0.15, 0.092, 0.675, k % 2 ? 0xc88748 : 0xdb994e, 0, -k * 0.047);
      for (const side of [-1, 1]) {
        if (k % 3 === 0) part('tube', 0.156 * k, h - 0.17, 0.31 * side, 0.047, 0.978, 0.047, oak);
        part('box', 0.156 * k, h + 0.269, 0.31 * side, 0.17, 0.044, 0.043, beam, 0, -k * 0.047);
      }
    }
  } else if (mode === 'gate') {
    for (const k of [-1, 1]) {
      part('box', k * 0.61, 0.13, 0, 0.39, 1.3, 0.49, sand);
      part('box', k * 0.61, 0.77, 0, 0.484, 0.14, 0.57, cream);
      for (const j of [-1, 1]) part('box', k * 0.61, 0.917, 0.18 * j, 0.435, 0.16, 0.14, cream);
      part('box', k * 0.405, 0.34, 0, 0.057, 1.58, 0.133, beam);
    }
    part('box', 0, 1.035, 0, 1.03, 0.091, 0.183, oak);
    const h = open ? 0.614 : 0.075;
    for (let k = 0; k < 6; k++)
      part('box', 0, h + k * 0.171 - 0.52, 0, 0.789, 0.163, 0.093, 0xad6235);
    for (const k of [-1, 1]) part('box', k * 0.24, h - 0.08, 0.054, 0.057, 1, 0.043, beam);
    part('ball', 0, 1.092, 0, 0.124, 0.124, 0.124, open ? 0x56ce92 : 0xff6147);
  }
}

export function castleAt(castles: Batch, [x, z]: Point, y: number, yaw: number, flagColor: number) {
  const b = castles.add,
    wood = 0x713f2d,
    { cos, sin, PI } = Math;
  const sand = 0xf3bf73,
    light = 0xffda8c,
    trim = 0xf9cb7a,
    shade = 0x955537;
  const t = yaw,
    S = sin(t),
    C = cos(t);
  function part(
    k: Parameters<typeof b>[0],
    u: number,
    h: number,
    v: number,
    w: number,
    height: number,
    l: number,
    c: number,
    rot = 0,
    rz = 0,
  ) {
    b(k, x + u * C + v * S, y + h, z + v * C - u * S, w, height, l, c, 0, t + rot, rz);
  }
  castles.shade(x, y + 0.043, z, 1.52);
  part('taper', 0, 0.056, 0, 1.13, 0.22, 1.13, sand);
  for (const k of [-1, 1]) {
    part('box', k * 0.62, 0.37, 0, 0.23, 0.65, 1.27, sand);
    part('box', 0, 0.37, k * 0.62, 1.27, 0.65, 0.23, sand);
    for (let j = -1; j <= 1; j++) {
      part('box', j * 0.289, 0.761, k * 0.62, 0.154, 0.154, 0.243, light);
      part('box', k * 0.62, 0.761, j * 0.289, 0.243, 0.154, 0.154, light);
    }
  }
  function tower(u: number, v: number, s: number, flag: number) {
    part('taper', u, 0.554 * s, v, 0.31 * s, 1.035 * s, 0.31 * s, trim);
    part('tube', u, 1.03 * s, v, 0.313 * s, 0.141 * s, 0.313 * s, light);
    part('tube', u, 0.15 * s, v, 0.341 * s, 0.16 * s, 0.341 * s, sand);
    for (let j = 0; j < 7; j++) {
      const r = (j * PI * 2) / 7;
      part(
        'box',
        u + 0.249 * s * sin(r),
        1.174 * s,
        v + 0.249 * s * cos(r),
        0.124 * s,
        0.176 * s,
        0.139 * s,
        light,
        r,
      );
    }
    part('box', u, 0.75 * s, v + 0.26 * s, 0.068 * s, 0.165 * s, 0.04 * s, shade);
    if (flag) {
      part('tube', u, 1.45 * s, v, 0.018, 0.83 * s, 0.018, wood);
      for (let j = 0; j < 6; j++)
        part(
          'box',
          u + s * (0.03 + 0.057 * j),
          s * (1.723 + 0.028 * sin(j)),
          v + 0.03 * sin(j),
          s * 0.068,
          s * (0.216 - j * 0.028),
          0.023,
          flag,
        );
    }
  }
  tower(0, -0.124, 1.45, flags[flagColor]);
  for (let k = 0; k < 4; k++)
    tower(
      k % 2 ? 0.63 : -0.63,
      k < 2 ? -0.63 : 0.63,
      k < 2 ? 0.96 : 0.84,
      [0x20a499, 0xffb019, 0, 0][k],
    );
  part('box', 0, 0.245, 0.75, 0.406, 0.48, 0.064, shade);
  part('ball', 0, 0.48, 0.751, 0.204, 0.19, 0.045, shade);
  for (let j = 0; j < 9; j++) {
    const r = (j - 4) * 0.35;
    part('box', sin(r) * 0.251, 0.457 + cos(r) * 0.251, 0.786, 0.083, 0.125, 0.084, light, 0, -r);
  }
}
