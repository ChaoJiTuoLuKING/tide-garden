import * as T from 'three';
import { createSculpture, type Batch } from '../features/sculpture/createSculpture';
import { random } from '../config/scene';
import { altitude, line, shrubBank, CREST, STEPS, type Valley } from './basin';
import { noise, type Climate } from './paddies';

const { sin, cos, max, abs, min } = Math;
export function tree(b: Batch, x: number, y: number, z: number, r: number, t: number) {
  const a = b.add;
  a('taper', x, y + r * 0.48, z, 0.062 * r, 0.98 * r, 0.062 * r, 0x624330);
  const dark = [0x215f49, 0x45732b, 0x376541, 0x266652, 0x527929][t % 5];
  if (t % 4 === 0) {
    for (let i = 0; i < 3; i++)
      a(
        'cone',
        x,
        y + r * (0.8 + i * 0.31),
        z,
        r * (0.43 - 0.08 * i),
        r * 0.91,
        r * (0.43 - 0.08 * i),
        i === 2 ? 0x639335 : dark,
      );
  } else {
    for (let i = 0; i < 6; i++) {
      const u = i * 2.4 + t;
      const d = i < 5 ? 0.27 * r : 0;
      a(
        'chip',
        x + d * sin(u),
        y + r * (0.83 + i * 0.089),
        z + d * cos(u),
        0.377 * r,
        r * (0.39 + 0.13 * sin(t)),
        0.37 * r,
        i < 3 ? dark : [0x7aab33, 0x4e9436, 0xa1b536, 0x3e8850, 0x649b45][t % 5],
        u,
        t,
      );
    }
  }
}

export function landscape(scene: T.Scene, v: Valley, c: Climate) {
  const rng = random(4331),
    b = createSculpture(scene, 3600),
    a = b.add;
  const base = altitude(0) + 0.47;
  const color = new T.Color(),
    lo = new T.Color(),
    hi = new T.Color();
  const groundMat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    flatShading: true,
  });
  function surface(
    nx: number,
    ny: number,
    point: (u: number, w: number) => [number, number, number, number, number],
    material: T.Material = groundMat,
  ) {
    const g = new T.PlaneGeometry(1, 1, nx, ny),
      cols: number[] = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      const [x, y, z, tint, light] = point((i % (nx + 1)) / nx, Math.floor(i / (nx + 1)) / ny);
      g.attributes.position.setXYZ(i, x, y, z);
      color.set(tint).multiplyScalar(light);
      cols.push(color.r, color.g, color.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    scene.add(m);
  }
  const ridge = (x: number, d: number) => {
    const z = line(0, x) - d;
    const w =
      sin(x * 0.201 + d * 0.157) +
      sin(x * 0.473 + d * 0.22) * 0.33 +
      0.13 * sin(x * 0.99 + d * 0.86);
    const rise = max(0, d - 6);
    const y =
      base +
      min(1, rise * 0.32) *
        (1.2 +
          0.92 * w +
          1.26 * cos(x * 0.166 + d * 0.15) +
          1.68 * sin(0.247 * d + x * 0.052) +
          sin(0.76 * d) * 0.31) +
      rise * 0.127;
    return { y, z };
  };
  surface(310, 84, (u, w) => {
    const x = u * 196 - 98,
      d = 1 + w * 117,
      { y, z } = ridge(x, d);
    const t = T.MathUtils.smoothstep(d, 5, 40);
    return [
      x,
      y,
      z,
      lo.set(0x81a93c).lerp(hi.set(0x24665b), t).getHex(),
      0.75 + 0.21 * sin(0.34 * x + 0.5 * d) + rng() * 0.17,
    ];
  });
  for (let i = 0; i < 1550; i++) {
    const x = rng() * 95 - 47.5,
      d = 7 + 28 * rng(),
      { y, z } = ridge(x, d);
    tree(b, x, y - 0.44, z, 0.92 + rng() * 1.57, Math.floor(rng() * 10));
  }
  // Whitewashed village and tiled roofs on the bench above the intake.
  function cottage(x: number, z: number, s: number) {
    const roof = rng() > 0.27 ? 0x354756 : 0x914732;
    const h = 0.76 * s;
    a('box', x, base + h / 2, z, 1.21 * s, h, 0.91 * s, 0xffe2ad);
    a('box', x, base + 0.12 * s, z, 1.24 * s, 0.24 * s, 0.94 * s, 0x78543c);
    a('box', x, base + 0.27 * s, z + 0.46 * s, 0.23 * s, 0.54 * s, 0.06 * s, 0x58372a);
    for (const k of [-1, 1]) {
      a(
        'box',
        x + k * 0.395 * s,
        base + 0.44 * s,
        z + 0.467 * s,
        0.23 * s,
        0.24 * s,
        0.05 * s,
        0x673b26,
      );
      a(
        'box',
        x + k * 0.395 * s,
        base + 0.44 * s,
        z + 0.499 * s,
        0.162 * s,
        0.167 * s,
        0.025 * s,
        0xffb953,
      );
      a(
        'box',
        x,
        base + h + 0.08 * s,
        z + 0.284 * k * s,
        1.57 * s,
        0.105 * s,
        0.71 * s,
        roof,
        k * 0.534,
      );
      for (let j = -4; j <= 4; j++)
        a(
          'box',
          x + j * 0.17 * s,
          base + h + 0.136 * s,
          z + 0.284 * k * s,
          0.041 * s,
          0.033 * s,
          0.71 * s,
          0x596364,
          k * 0.534,
        );
    }
    a('box', x, base + h + 0.294 * s, z, 1.66 * s, 0.091 * s, 0.11 * s, roof);
    b.shade(x, base, z, 1.36 * s);
  }
  for (const [cx, n] of [
    [-22, 3],
    [-9, 5],
    [6, 4],
    [19, 3],
  ]) {
    for (let j = 0; j < n; j++) {
      const x = cx + 1.86 * j;
      cottage(x, line(0, x) - 3.15, 0.77 + rng() * 0.4);
    }
  }
  for (let j = 0; j < 113; j++) {
    const x = rng() * 57 - 28.5,
      z = line(0, x) - (j % 2 ? 5.54 : 1.77);
    if (j % 2 === 0 && cos(x * 0.73) > 0.1) continue;
    tree(b, x, base, z, 0.43 + rng() * 1.36, j);
  }
  // Stream and both wooded valley slopes close the edges of the terrain.
  const river = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  river.onBeforeCompile = (s) => {
    s.uniforms.time = c.time;
    s.vertexShader =
      'varying vec2 p;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\np=position.xz;');
    s.fragmentShader =
      'varying vec2 p;uniform float time;\n' +
      noise +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb+=.095*fb(p*1.2)+.56*pow(n(p*vec2(2.,22.)-vec2(time*3.,time*.5)),7.);',
      );
  };
  surface(
    600,
    2,
    (u, w) => {
      const x = u * 58 - 29;
      return [x, -0.52, line(STEPS, x) + 0.125 + 4.7 * w, w === 0.5 ? 0x52acaf : 0x267e82, 1];
    },
    river,
  );
  // A broad, flat alluvial bench on the opposite bank, bounded by wooded foothills.
  surface(400, 4, (u, w) => {
    const x = u * 58 - 29,
      z = line(STEPS, x) + 3;
    return [
      x,
      w === 0 ? -0.91 : -0.16,
      w === 0 ? z : z + 1.5 + ((25 - z - 1.5) * (w - 0.25)) / 0.75,
      w < 0.5 ? 0x729a3b : 0x92b34a,
      0.91 + 0.16 * rng(),
    ];
  });
  surface(210, 105, (u, w) => {
    const x = u * 94 - 47,
      z = 25 + w * 46,
      h = max(0, abs(x) - 28, z - 50);
    return [
      x,
      -0.16 + h * (0.24 + 0.095 * sin(x * 0.4 + z * 0.33)),
      z,
      0x91b74e,
      0.93 + 0.065 * sin(x * 1.34 + z) + rng() * 0.07,
    ];
  });
  for (let i = 0; i < 205; i++) {
    const x = 58 * rng() - 29,
      z = line(STEPS, x) + 4.5 + rng() * (20 - line(STEPS, x));
    if (abs(x) < 1.45) continue;
    if (i % 3 === 0) a('rock', x, -0.22, z, 0.32, 0.23, 0.34, 0x838672);
    else tree(b, x, -0.21, z, 0.47 + 1.26 * rng(), i);
  }
  for (let i = 0; i < 420; i++) {
    const x = rng() * 69 - 34.5,
      z = 25 + rng() * 34,
      h = max(0, abs(x) - 28, z - 50);
    if (h > 0)
      tree(b, x, -0.24 + h * (0.24 + 0.095 * sin(x * 0.4 + z * 0.33)), z, 0.89 + 1.39 * rng(), i);
  }
  for (const side of [-1, 1]) {
    function slope(r: number, d: number): [number, number, number] {
      const t = min(15, max(0, Math.floor(r))),
        x = side * (28.98 + d);
      const z = line(t, side * 29) + (line(t + 1, side * 29) - line(t, side * 29)) * (r - t);
      const y = r < 0 ? base : r >= 16 ? -0.74 : altitude(t) + 0.274;
      return [x, y + 0.18 * d + min(d, 3) * (0.21 * sin(r * 1.15 + d * 0.2) + 0.22), z];
    }
    surface(33, 340, (u, w) => [...slope(-3 + w * 34, u * 60), 0x477639, 0.69 + rng() * 0.39]);
    for (let i = 0; i < 510; i++) {
      const [x, y, z] = slope(-2 + rng() * 25, 0.2 + 13 * rng());
      tree(b, x, y - 0.34, z, 0.68 + 1.78 * rng(), i);
    }
  }
  b.flush();
  const planted = createSculpture(scene, 1900);
  function orchard(earth?: import('./earth').Earth) {
    planted.reset();
    const rng = random(912),
      a = planted.add;
    for (const p of v.fields) {
      // Scrub, boulders and flowering shrubs grow on the short transverse banks.
      const prior = earth?.tiles[p.id - 1];
      let intact = true;
      if (earth && prior && prior.p.row === p.row)
        for (let i = prior.start + prior.nx - 1; i < prior.end; i += prior.nx)
          if (Math.abs(earth.side[i] - 0.307) > 0.001) intact = false;
      if (shrubBank(p) && intact) {
        const x = p.left,
          z0 = line(p.row, x),
          z1 = line(p.row + 1, x);
        const span = z1 - z0;
        for (let j = 0; j < 13; j++) {
          const z = z0 + span * (0.15 + 0.71 * rng()),
            r = 0.055 + rng() * 0.145;
          a('chip', x, p.y + 0.206, z, r, r * 1.1, r * 1.5, j % 3 ? 0x63902b : 0x97b936);
          if (j % 2)
            a(
              'chip',
              x + r * 0.54,
              p.y + 0.2 + r,
              z,
              0.038,
              0.039,
              0.041,
              j % 4 === 1 ? 0xffb844 : 0xfff4cd,
            );
        }
        if (span > 1.21) {
          tree(planted, x, p.y + 0.294, z0 + 0.49 * span, 0.61 + 0.43 * rng(), p.id);
          if (span > 2.4) tree(planted, x, p.y + 0.294, z0 + 0.76 * span, 0.45, p.id + 1);
        }
      }
      for (let i = 0; i < 33; i++) {
        const x = p.left + (p.right - p.left) * rng(),
          z = line(p.row + 1, x);
        if (earth && earth.lip[earth.index(p.id, x, 1)] < 0.245) continue;
        const r = 0.019 + 0.048 * rng();
        a('chip', x, p.y + 0.18, z + 0.091, r * 2, r, r, 0.3 > rng() ? 0xa7bc31 : 0x538c2e);
      }
    }
    for (const p of v.fields)
      for (const x of p.trees)
        tree(
          planted,
          x,
          p.y + (earth ? earth.lip[earth.index(p.id, x, 1)] : CREST) - 0.014,
          line(p.row + 1, x),
          0.62 + 0.26 * sin(x * 12),
          p.id,
        );
    planted.flush();
  }
  orchard();
  // Soft banks of mist in the ravines behind the hamlet.
  const mist = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...c },
    vertexShader: `
 varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      noise +
      `varying vec2 u;uniform float time;
 void main(){vec2 p=vec2(u.x*14.+time*.021,u.y*2.);float f=fb(p);
 float a=sin(u.y*3.14159)*smoothstep(.22,.85,f)*.81;
 gl_FragColor=vec4(.91,.975,.906,a);
 #include <colorspace_fragment>
 }`,
  });
  for (let i = 0; i < 4; i++) {
    const m = new T.Mesh(new T.PlaneGeometry(166, 7 + i * 2), mist);
    m.position.set(0, 11.5 + i * 1.5, -24 - 9 * i);
    scene.add(m);
  }
  return orchard;
}
