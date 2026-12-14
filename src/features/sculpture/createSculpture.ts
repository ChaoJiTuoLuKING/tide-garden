import * as T from 'three';
// One draw per primitive family. Reuse the instance buffers when a stroke changes the island.
export function createSculpture(parent: T.Object3D, max = 1600, wind?: { value: number }) {
  const geometries = {
    ball: new T.IcosahedronGeometry(1, 1),
    chip: new T.IcosahedronGeometry(1, 0),
    box: new T.BoxGeometry(),
    cone: new T.ConeGeometry(1, 1, 9),
    tube: new T.CylinderGeometry(1, 1, 1, 12),
    taper: new T.CylinderGeometry(0.77, 1, 1, 12),
    rock: new T.DodecahedronGeometry(1, 0),
    disk: new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2),
  };
  type Shape = keyof typeof geometries;
  const store = {} as Record<Shape, T.InstancedMesh>;
  const d = new T.Object3D(),
    c = new T.Color(),
    mat = new T.MeshLambertMaterial();
  if (wind) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.gardenTime = wind;
      shader.vertexShader =
        'uniform float gardenTime;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vec3 root=instanceMatrix[3].xyz;
        float phase=dot(root.xz,vec2(1.24,.82))+gardenTime*1.62;
        float breeze=sin(phase)*.65+sin(phase*1.65+gardenTime*.87)*.35;
        float height=length(instanceMatrix[1].xyz);
        float blade=(1.-smoothstep(.03,.16,height))*smoothstep(-1.,1.,position.y);
        vec3 delta=vec3(breeze*(.019*blade+.029*smoothstep(1.12,2.65,root.y)),0.,.007*cos(phase)*blade);
        mat3 axes=mat3(instanceMatrix);
        transformed+=vec3(dot(delta,axes[0]),dot(delta,axes[1]),dot(delta,axes[2]))/max(vec3(.00001),vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2])));
      `,
        );
    };
    mat.customProgramCacheKey = () => 'tide-garden-foliage';
  }
  const ao = new T.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false });
  ao.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 coord;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n coord=position.xz;',
      );
    shader.fragmentShader =
      'varying vec2 coord;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'diffuseColor.a*=1.-smoothstep(.12,1.,length(coord));\n#include <opaque_fragment>',
      );
  };
  for (const k of Object.keys(geometries) as Shape[]) {
    const m = (store[k] = new T.InstancedMesh(
      geometries[k],
      k === 'disk' ? ao : mat,
      k === 'chip' ? max * 5 : max,
    ));
    m.count = 0;
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = k !== 'disk';
    parent.add(m);
  }
  function add(
    k: Shape,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    color: string | number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const m = store[k];
    if (m.count >= m.instanceMatrix.count) return;
    d.position.set(x, y, z);
    d.rotation.set(rx, ry, rz, 'YXZ');
    d.scale.set(w, h, l);
    d.updateMatrix();
    m.setMatrixAt(m.count, d.matrix);
    m.setColorAt(m.count++, c.set(color));
  }
  function shade(x: number, y: number, z: number, r: number) {
    add('disk', x, y + 0.016, z, r, 1, r * 0.89, 0x503c33);
  }
  function reset() {
    for (const m of Object.values(store)) m.count = 0;
  }
  function flush() {
    for (const m of Object.values(store)) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.visible = m.count > 0;
    }
  }
  return { add, shade, reset, flush };
}
export type Batch = ReturnType<typeof createSculpture>;
