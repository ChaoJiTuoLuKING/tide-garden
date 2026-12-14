import * as T from 'three';
import { type Land, N, cell, px, pz } from './land';
import { createSculpture } from './sculpture/createSculpture';
// Sample downhill flux at the actual lip. The topographic shader draws the
// sheet on the rock face, these streams leap clear of it and land in foam.
export function cascade(scene: T.Scene, land: Land, h: Float32Array) {
  const batch = createSculpture(scene, 1400),
    a = batch.add,
    w = land.water;
  const offsets = [1, -1, N, -N];
  // A curved strip per flowing edge. Tangents start horizontal and accelerate
  // downwards. Adjacent strips overlap slightly to hide grid seams.
  const segments = 10,
    limit = 96,
    geom = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(limit * (segments + 1) * 6), 3);
  const uv = new T.BufferAttribute(new Float32Array(limit * (segments + 1) * 4), 2);
  const indices: number[] = [];
  for (let j = 0; j < limit; j++)
    for (let k = 0; k < segments; k++) {
      const n = (j * (segments + 1) + k) * 2;
      indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
  geom.setAttribute('position', pos);
  geom.setAttribute('uv', uv);
  geom.setIndex(indices);
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float time;
     void main(){
       float x=v.x*38.+.29*sin(v.y*9.-time*6.);
       float foam=.48+.25*sin(x)+.18*sin(2.57*x-.75)+.12*sin(v.y*23.-time*24.+x);
       foam+=pow(1.-v.y,4.)*.24+pow(v.y,4.)*.47;
       gl_FragColor=vec4(mix(vec3(.115,.627,.795),vec3(.94,1.,1.),smoothstep(.1,1.1,foam)),1.);
       #include <colorspace_fragment>
     }`,
  });
  const sheet = new T.Mesh(geom, material);
  sheet.frustumCulled = false;
  scene.add(sheet);
  return function animate(t: number) {
    material.uniforms.time.value = t;
    batch.reset();
    const sources = [land.lake, ...land.items.filter((o) => o.mode === 'spring').map((o) => o.p)];
    for (const [x, z] of sources) {
      const y = h[cell(x, z)];
      if (land.wet[cell(x, z)] < 0.012) continue;
      for (let j = 0; j < 16; j++) {
        const k = (t * 1.46 + j * 0.221) % 1,
          r = k * 0.29,
          s = 0.029 * (1 - k * 0.77);
        a(
          'ball',
          x + Math.sin(j * 4) * r,
          y + 0.026 + 4 * k * (1 - k) * (0.15 + 0.032 * (j % 5)),
          z + Math.cos(j * 4) * r,
          s,
          s * 1.24,
          s,
          0xeaffff,
        );
      }
    }
    let streams = 0;
    for (let m = 0; m < w.count && streams < limit; m++) {
      const i = w.cells[m];
      if (w.depth[i] < 0.001 || w.speed[i] < 0.019) continue;
      for (let j = 0; j < 4 && streams < limit; j++) {
        const d = offsets[j],
          f = w.flux[i * 4 + j];
        if (f < 0.00043 || h[i] - h[i + d] < 0.24 || h[i - d] - h[i] > 0.24) continue;
        let k = i + d;
        for (let e = 0; e < 6 && h[k] - h[k + d] > 0.075; e++) k += d;
        if (h[i] - h[k] < 0.49) continue;
        const x = px(i),
          z = pz(i),
          X = px(k) - x,
          Z = pz(k) - z,
          H = h[i] - h[k];
        const force = Math.min(1, f * 122 + 0.19);
        const span = Math.hypot(X, Z);
        for (let n = 0; n <= segments; n++) {
          const u = n / segments,
            ix = 2 * (streams * (segments + 1) + n);
          for (let side = 0; side < 2; side++) {
            const delta = (side - 0.5) * (0.101 + 0.011 * force),
              lateral = delta / span;
            pos.setXYZ(
              ix + side,
              x + X * u * 1.08 + Z * lateral,
              h[i] - H * u * u + 0.014 - 0.024 * u,
              z + Z * u * 1.08 - X * lateral,
            );
            uv.setXY(ix + side, (x * Z - z * X) / span + delta, u);
          }
        }
        streams++;
        for (let n = 0; n < 8; n++) {
          const u = (t * (1.46 + n * 0.08) + n * 0.63 + i * 0.249) % 1,
            angle = i * 3 + n * 4.3,
            r = 0.27 * u * force,
            s = (0.097 - 0.068 * u) * (0.47 + force * 0.6);
          const U = x + X * 1.08 + r * Math.sin(angle),
            V = z + Z * 1.08 + r * Math.cos(angle);
          a(
            'chip',
            U,
            h[k] + 0.038 + Math.sin(u * Math.PI) * force * (n % 3 ? 0.137 : 0.54),
            V,
            s,
            s,
            s,
            n % 3 ? 0xf3ffff : 0xa2ecff,
          );
        }
      }
    }
    geom.setDrawRange(0, streams * segments * 6);
    pos.needsUpdate = uv.needsUpdate = true;
    batch.flush();
  };
}
