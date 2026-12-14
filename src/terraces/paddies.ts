import * as T from 'three';
import { altitude, footpath, CREST, line, STEPS, Valley, type Plot } from './basin';
import { Earth, bands } from './earth';
export const noise = `
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .55*n(p)+.26*n(p*2.1+32.)+.13*n(4.3*p)+.06*n(p*8.7);}
`;
export type Climate = {
  time: { value: number };
  rain: { value: number };
  focus: { value: number };
  zoom: { value: number };
};
const { sin, abs, min, max } = Math;
export function paddies(scene: T.Scene, v: Valley, climate: Climate, earth: Earth) {
  const data = new Float32Array(64 * 4),
    tex = new T.DataTexture(data, 64, 1, T.RGBAFormat, T.FloatType);
  tex.needsUpdate = true;
  const uniforms = { ...climate, states: { value: tex } };
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const bankMat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  for (const m of [mat, bankMat]) {
    m.customProgramCacheKey = () => (m === mat ? 'field-v3' : 'bund-v3');
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader =
        'varying vec3 edit;varying vec3 wp;varying vec2 coords;varying float pid;attribute float idx;attribute vec3 terrain;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
 wp=(modelMatrix*vec4(position,1.)).xyz;coords=uv;pid=idx;edit=terrain;`,
        );
      s.fragmentShader =
        'varying vec3 edit;varying vec3 wp;varying vec2 coords;varying float pid;uniform float time,rain,focus;uniform sampler2D states;\n' +
        noise +
        s.fragmentShader;
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec2 p=wp.xz;
 float mottle=n(p*4.2),grain=hash(floor(p*132.));
 float shadow=smoothstep(.29,.66,fb(p*.106+vec2(time*.023,0.)));
 float illumination=.81+.30*shadow;
 ` +
          (m === bankMat
            ? `
 diffuseColor.rgb*=(.70+.38*mottle+.13*grain+.16*n(p*18.))*illumination;
 `
            : `
 vec4 field=texture2D(states,vec2((pid+.5)/64.,.5));
 float wet=smoothstep(.001,.023,edit.y);
 float trench=smoothstep(.008,.085,-edit.x);
 float mound=smoothstep(.01,.15,edit.x);
 float rice=field.y*step(field.z,coords.x)*(1.-smoothstep(.004,.036,abs(edit.x)));
 float edge=min(min(coords.y,1.-coords.y)*1.85,min(coords.x,1.-coords.x)*13.);
 vec3 view=normalize(cameraPosition-wp);
 vec3 ground=mix(vec3(.168,.087,.048),vec3(.31,.19,.083),mottle)*(.7+.33*grain);
 float r=n(p*vec2(2.,27.)+vec2(time*.38,time*.88));
 vec2 reflected=vec2(-view.x,view.z)*3.2+.011*sin(p*7.+time)+.038*r;
 float cloud=smoothstep(.41,.77,fb(reflected*2.38+time*.012));
 float glow=exp(-pow(abs(view.x-.27+.022*sin(p.y*4.2)) *4.33,2.));
 vec3 sky=mix(vec3(.023,.213,.281),vec3(.35,.779,.947),clamp(view.z*.94-.65+.22*mottle+.27*hash(vec2(pid,9.)),0.,1.));
 sky=mix(sky,vec3(.93,.947,.90),cloud*.56);
 sky=mix(sky,vec3(1.12,.704,.38),glow*.68);
 sky*=.86+.15*r+.17*hash(vec2(pid,5.));
 sky+=glow*pow(r,7.)*vec3(2.1,1.9,1.47);
 sky=mix(sky,vec3(.21,.37,.43),rain*.46);
 float glints=pow(max(0.,sin(85.*p.y+time*3.+mottle*18.)),16.)*step(.67,r);
 sky+=glints*(.14+glow*.61);
 float reflectance=smoothstep(.01,.25,edge)*.40+.58;
 vec3 surface=sky*reflectance;
 ground=mix(ground,mix(vec3(.35,.16,.045),vec3(.88,.53,.16),mottle*.67+grain*.23),mound);
 float eddy=fb(p*vec2(3.,6.)-vec2(0.,time*1.72));
 vec3 blue=mix(vec3(.007,.245,.33),vec3(.065,.774,.821),.22+eddy*.78);
 surface=mix(surface,blue+.16*glints,trench*.94);
 surface+=vec3(.71,.91,.95)*smoothstep(.54,.83,eddy)*min(1.,edit.z*5.);
 surface+=vec3(.11,.18,.14)*trench*(1.-smoothstep(.04,.09,-edit.x));
 vec3 shoots=mix(vec3(.092,.351,.018),vec3(.37,.59,.029),rice);
 shoots=mix(shoots,vec3(.91,.542,.044),smoothstep(.72,1.,rice));
 shoots*=.74+grain*.26+.18*mottle;
 float cover=smoothstep(.11,.7,rice)*.89;
 vec3 fieldCol=mix(ground,surface,wet);
 fieldCol=mix(fieldCol,shoots,cover)*(.83+.17*illumination);
 fieldCol*=.69+.31*smoothstep(.0,.13,edge);
 float highlight=1.-step(.35,abs(focus-pid));
 diffuseColor.rgb=mix(fieldCol,vec3(1.,.89,.38),highlight*(.09+.73*(1.-smoothstep(0.,.06,edge))));
 `),
      );
      if (m === mat)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `outgoingLight=mix(outgoingLight,diffuseColor.rgb,.85*wet*(1.-cover));
 #include <opaque_fragment>`,
        );
    };
  }
  const picks: T.Mesh[] = [];
  // Horizontal bed and free surface. Banks are separate geometry so a drop
  // cannot tilt the water mesh into the level below.
  type Vertex = [number, number, number];
  const pos: number[] = [],
    col: number[] = [],
    indices: number[] = [];
  const rgb = new T.Color();
  function strip(n: number, f: (i: number) => [Vertex, Vertex], c1: number, c2: number) {
    let k = pos.length / 3;
    for (let j = 0; j <= n; j++, k += 2) {
      const [a, b] = f(j);
      pos.push(...a, ...b);
      for (const c of [c1, c2]) {
        rgb.set(c);
        col.push(rgb.r, rgb.g, rgb.b);
      }
      if (j < n) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const bankEnd: number[] = [];
  const moving: { i: number; cell: number; h: number; side: boolean }[] = [];
  const ground = new Float32Array(earth.length * 3);
  for (const { p, start, nx } of earth.tiles) {
    const { left, right, row, y } = p,
      n = nx - 1;
    const xs = Array.from({ length: nx }, (_, i) => earth.x[start + i]);
    const geo = new T.PlaneGeometry(1, 1, n, bands);
    for (let i = 0; i < nx * (bands + 1); i++) {
      geo.attributes.position.setXYZ(i, earth.x[start + i], y + p.depth, earth.z[start + i]);
      geo.attributes.uv.setXY(i, (i % nx) / n, Math.floor(i / nx) / bands);
    }
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    geo.boundingSphere!.radius += 2;
    geo.setAttribute(
      'terrain',
      new T.BufferAttribute(ground.subarray(start * 3, (start + nx * (bands + 1)) * 3), 3),
    );
    geo.setAttribute(
      'idx',
      new T.BufferAttribute(new Float32Array(nx * (bands + 1)).fill(p.id), 1),
    );
    const mesh = new T.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.userData.plot = p.id;
    scene.add(mesh);
    picks.push(mesh);
    const prev = pos.length / 3;
    const nextY = row === STEPS - 1 ? -0.83 : altitude(row + 1);
    const tiers = [
      [-0.138, -0.03, 0x645335],
      [-0.082, 0.18, 0x7e9737],
      [-0.057, CREST, 0xc1cc54],
      [0.055, CREST, 0xb3c647],
      [0.088, 0.18, 0x709430],
      [0.135, 0.063, 0x42652b],
      [0.204, nextY - y - 0.036, 0x413829],
    ];
    for (let t = 1; t < tiers.length; t++) {
      const [a, h, c] = tiers[t - 1],
        [b, k, d] = tiers[t];
      strip(
        n,
        (j) => {
          const x = xs[j],
            z = line(row + 1, x);
          return [
            [x, y + h, z + a],
            [x, y + k, z + b],
          ];
        },
        c,
        d,
      );
    }
    for (let i = prev; i < pos.length / 3; i++)
      if (pos[i * 3 + 1] > y - 0.05)
        moving.push({
          i,
          cell: start + bands * nx + (Math.floor((i - prev) / 2) % nx),
          h: pos[i * 3 + 1] - y,
          side: false,
        });
    for (const x of [left, ...(right === 29 ? [right] : [])]) {
      const sideStart = pos.length / 3;
      const z0 = line(row, x),
        z1 = line(row + 1, x);
      const profile = footpath(p)
        ? [
            [-0.195, -0.022],
            [-0.132, 0.307],
            [0.132, 0.307],
            [0.195, -0.022],
          ]
        : [
            [-0.102, -0.022],
            [-0.055, 0.307],
            [0.055, 0.307],
            [0.103, -0.022],
          ];
      for (let j = 1; j < 4; j++)
        strip(
          12,
          (k) => {
            const w = k / 12,
              u = x + 0.034 * sin(w * 6.28);
            return [profile[j - 1], profile[j]].map(([off, r]) => [
              u + off,
              y + r,
              z0 + (z1 - z0) * w,
            ]) as [Vertex, Vertex];
          },
          [0, 0x5c7633, 0xd6b853, 0x88a548][j],
          [0, 0x9ba53f, 0xb5ba49, 0x6a5b28][j],
        );
      if (x === left && left > -29) {
        const prior = earth.tiles[p.id - 1];
        for (let i = sideStart; i < pos.length / 3; i++) {
          const k = Math.floor((i - sideStart) / 2) % (bands + 1);
          moving.push({
            i,
            cell: prior.start + (k + 1) * prior.nx - 1,
            h: pos[i * 3 + 1] - y,
            side: true,
          });
        }
      }
    }
    bankEnd.push(indices.length / 3);
  }
  // Upper feeder channel follows a horizontal bench along the forest.
  const head = altitude(0) + 0.47;
  const intake = v.rows[0].map((p) => (p.left + p.right) / 2);
  for (const [z1, h1, z2, h2, c, d] of [
    [-2, head, -0.68, head, 0x426a26, 0x9ab444],
    [-0.68, head, -0.55, head - 0.22, 0x8ca449, 0x505731],
    [-0.55, head - 0.22, -0.13, head - 0.22, 0x468e91, 0x72bbbf],
    [-0.13, head - 0.22, -0.08, head - 0.016, 0x617d2e, 0xa4b63c],
    [-0.08, head - 0.016, 0.026, head - 0.016, 0xa1ba39, 0x9ba637],
    [0.026, head - 0.016, 0.215, head - 0.55, 0x708232, 0x453729],
  ]) {
    strip(
      500,
      (j) => {
        const x = -29 + (58 * j) / 500,
          z = line(0, x);
        const low = intake.some((u) => Math.abs(x - u) < 0.215) ? head - 0.22 : head;
        return [
          [x, z1 > -0.54 ? min(h1, low) : h1, z + z1],
          [x, z2 > -0.54 ? min(h2, low) : h2, z + z2],
        ];
      },
      c,
      d,
    );
  }
  const bankGeo = new T.BufferGeometry();
  bankGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  bankGeo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  bankGeo.setAttribute('idx', new T.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  bankGeo.setIndex(indices);
  const banks = new T.Mesh(bankGeo, bankMat);
  banks.castShadow = banks.receiveShadow = true;
  scene.add(banks);
  function notches() {
    const attr = bankGeo.attributes.position;
    for (const { i, cell, h, side } of moving) {
      const rim = side ? earth.side[cell] : earth.lip[cell];
      const limit = side ? 0.307 : CREST;
      attr.setY(i, earth.floor[cell] + (h > limit - 0.005 ? rim : min(h, rim)));
    }
    for (const { p, start, end } of earth.tiles) {
      const g = picks[p.id].geometry;
      for (let i = start; i < end; i++) g.attributes.position.setY(i - start, p.y + earth.bed[i]);
      g.computeVertexNormals();
    }
    attr.needsUpdate = true;
    bankGeo.computeVertexNormals();
  }
  notches();
  // Two thin foam rings spread from each falling jet and fade at the edge.
  const rings = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: climate.time },
      vertexShader: `varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `varying vec2 q;uniform float time;void main(){
 float f=length(q)+.047*n(q*15.+time);
 float bubble=smoothstep(.61,.86,n(q*24.+time*2.))*(1.-smoothstep(.12,.32,f));
 float wave=pow(.5+.5*cos(f*46.-time*6.),7.)*(1.-smoothstep(.17,.49,f));
 gl_FragColor=vec4(.86,1.,1.,.79*bubble+.52*wave);
 #include <colorspace_fragment>
 }`,
    }),
    2048,
  );
  rings.frustumCulled = false;
  scene.add(rings);
  const ringTransform = new T.Matrix4();
  const streamMat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { time: climate.time },
    vertexShader: `varying vec2 u;
 void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 u;uniform float time;
 void main(){
 float a=sin(23.*u.x+sin(time*2.+8.*u.y))+0.42*cos(41.*u.x+time*4.);
 float b=sin(time*10.+u.y*23.+a*1.5+u.x*7.);
 gl_FragColor=vec4(mix(vec3(.052,.49,.62),vec3(1.),.42+.17*a+.13*b+.24*(1.-smoothstep(.0,.28,u.y))),.89);
 #include <colorspace_fragment>
 }`,
  });
  // One dynamic mesh covers all active overflows. Each segment samples its
  // own upstream and downstream levels and follows the curved cut in the bank.
  const capacity = earth.tiles.reduce((sum, t) => sum + t.nx, 0) + 48;
  const streams = new T.BufferGeometry(),
    segments = 7;
  const jets = new Float32Array(capacity * (segments + 1) * 6);
  const uv = new Float32Array(capacity * (segments + 1) * 4),
    tri: number[] = [];
  for (let i = 0; i < capacity; i++)
    for (let k = 0; k < segments; k++) {
      const a = (i * (segments + 1) + k) * 2;
      tri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  streams.setAttribute('position', new T.BufferAttribute(jets, 3));
  streams.setAttribute('uv', new T.BufferAttribute(uv, 2));
  streams.setIndex(tri);
  const falls = new T.Mesh(streams, streamMat);
  falls.frustumCulled = false;
  scene.add(falls);
  let count = 0;
  function jet(
    x: number,
    z: number,
    width: number,
    r: number,
    top: number,
    bot: number,
    room: number,
    flux: number,
  ) {
    if (top <= bot || count >= capacity) return;
    const range = min(0.52, 0.42 * room + 0.052, 0.265 + 0.74 * Math.sqrt(flux));
    const radius = min(0.7, 0.17 + Math.sqrt(flux) * 1.45, room * 0.54);
    if (rings.count < 2048) {
      ringTransform.makeScale(radius, 1, radius * 0.71).setPosition(x, bot + 0.009, z + range);
      rings.setMatrixAt(rings.count++, ringTransform);
    }
    const start = count++ * (segments + 1) * 2;
    for (let side = 0; side < 2; side++) {
      const u = x + width * (side - 0.5),
        bank = line(r, u);
      for (let k = 0; k <= segments; k++) {
        const t = k / segments,
          f = max(0, (t - 0.36) / 0.64);
        const j = start + 2 * k + side;
        jets[j * 3] = u;
        jets[j * 3 + 1] = top - (top - bot) * f * f + (k === segments ? -0.014 : 0.007);
        jets[j * 3 + 2] = bank + (t < 0.36 ? -0.179 + t * 0.62 : 0.044 + f * (range - 0.044));
        uv[j * 2] = u * 2;
        uv[j * 2 + 1] = 1 - t;
      }
    }
  }
  function update(cuts: Float32Array) {
    count = 0;
    rings.count = 0;
    const { bed, water, x, falls: out, down, fx, fz, area } = earth;
    for (const { p, start, end, nx, dx } of earth.tiles) {
      const a = p.id * 4;
      data[a] = p.depth;
      data[a + 1] = p.rice;
      data[a + 2] = cuts[p.id];
      const g = picks[p.id].geometry,
        pos = g.attributes.position;
      for (let i = start; i < end; i++) {
        ground[i * 3] = bed[i];
        ground[i * 3 + 1] = water[i];
        ground[i * 3 + 2] = ((abs(fx[i]) + abs(fz[i])) / area[i]) * 16;
        pos.setY(i - start, p.y + bed[i] + water[i]);
      }
      pos.needsUpdate = true;
      g.attributes.terrain.needsUpdate = true;
      for (let i = end - nx; i < end; i++) {
        if (out[i] < 0.00022) continue;
        const j = down[i],
          r = p.row + 1,
          z = line(r, x[i]);
        const bottom = j < 0 ? -0.52 : earth.floor[j] + bed[j] + water[j];
        jet(
          x[i],
          z,
          dx * 1.035,
          r,
          p.y + bed[i] + water[i],
          bottom,
          j < 0 ? 2 : line(r + 1, x[i]) - z,
          out[i],
        );
      }
      if (p.row === 0) {
        for (let i = start; i < start + nx; i++) {
          if (abs(x[i] - (p.left + p.right) * 0.5) > 0.215 || water[i] + bed[i] >= 0.1749) continue;
          const z = line(0, x[i]);
          jet(
            x[i],
            z,
            dx * 1.035,
            0,
            head - 0.212,
            p.y + water[i] + bed[i],
            line(1, x[i]) - z,
            0.049,
          );
        }
      }
    }
    tex.needsUpdate = true;
    streams.setDrawRange(0, count * segments * 6);
    streams.attributes.position.needsUpdate = true;
    streams.attributes.uv.needsUpdate = true;
    rings.instanceMatrix.needsUpdate = true;
  }
  return { banks, bankEnd, tex, update, notches, picks, dispose: () => tex.dispose() };
}
