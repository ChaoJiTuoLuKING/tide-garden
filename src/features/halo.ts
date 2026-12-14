import * as T from 'three';
import { cell } from './land';
import type { Point } from '../config/scene';
import { createSculpture } from './sculpture/createSculpture';

// Draw the brush in terrain space. Heights, river banks and crests share
// the same projected footprint, including while the bed is changing.
export const haloShader = `
 vec2 rel=wp.xz-pen.xy;
 vec2 local=vec2(dot(rel,spin.xy),dot(rel,vec2(-spin.y,spin.x)));
 float hRad=length(local/max(vec2(.01),pen.zw));
 float visibility=state.x*(1.-smoothstep(.27,1.25,abs(wp.y-penHeight))*.97);
 if(visibility>0. && hRad<1.5){
  float r=abs(hRad-1.);
  float outline=1.-smoothstep(.022,.058,r);
  float glow=exp(-r*9.);
  float pool=1.-smoothstep(.05,.96,hRad);
  float gleam=.5+.5*cos(atan(local.y,local.x)*3.-uT*4.);
  outgoingLight=mix(outgoingLight,vec3(.93,.59,.135),visibility*(.13*pool+.32*glow));
  outgoingLight+=visibility*(vec3(1.,.54,.11)*(.75*glow+.34*pool+.16*gleam*pool)+vec3(1.,.94,.61)*outline*1.85+vec3(.87,.72,.42)*state.y*exp(-hRad*3.));
 }
`;
export function halo(scene: T.Scene, h: Float32Array) {
  const penHeight = { value: 0 },
    pen = new T.Vector4(),
    spin = new T.Vector2(1, 0),
    state = new T.Vector2();
  const light = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { strength: { value: 0 } },
      vertexShader: `varying vec2 point;void main(){point=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 point;uniform float strength;
 void main(){float u=abs(point.x-.5)*2.; float k=1.-point.y;
 float a=(exp(-u*u*6.)*.47+exp(-u*12.)*.38+.05*pow(abs(cos(u*13.)),8.))*(1.-u)*k*k;
 gl_FragColor=vec4(1.,.84,.39,a*strength);}`,
    }),
  );
  light.visible = false;
  light.renderOrder = 12;
  scene.add(light);
  const sparks = createSculpture(scene, 38);
  let enabled = false,
    rad = 0.5,
    thickness = 0.5,
    press = 0,
    fade = 0;
  function aim(p: Point, r: number, d = r, yaw = 0) {
    enabled = true;
    fade = 0;
    pen.setX(p[0]);
    pen.setY(p[1]);
    rad = r;
    thickness = d;
    spin.set(Math.cos(yaw), -Math.sin(yaw));
  }
  function release() {
    if (enabled) {
      fade = 0.36;
      enabled = false;
    }
  }
  function update(dt: number, t: number, down: boolean, yaw: number) {
    press += ((down && enabled ? 1 : 0) - press) * (1 - Math.exp(-dt * 23));
    fade = Math.max(0, fade - dt);
    const alpha = enabled ? 1 : fade / 0.36;
    const factor = 1 - 0.115 * press + 0.39 * (1 - alpha) + 0.021 * Math.sin(t * 5);
    pen.z = rad * factor;
    pen.w = thickness * factor;
    state.set(alpha, press);
    light.visible = alpha > 0.01;
    sparks.reset();
    if (light.visible) {
      const x = pen.x,
        z = pen.y,
        y = h[cell(x, z)],
        height = 1.54 + press * 1.08;
      penHeight.value = y;
      light.position.set(x, y + height * 0.5 - 0.05, z);
      light.rotation.y = yaw;
      light.scale.set(rad * 1.88, height, 1);
      light.material.uniforms.strength.value = alpha * (0.38 + press * 0.87);
      for (let j = 0; j < 20; j++) {
        const u = (j * 0.679 + t * 0.88) % 1,
          az = j * 2.4 + t * 0.48,
          r = (0.27 + (0.56 * (j % 4)) / 4) * Math.min(rad, 0.55);
        const X = x + Math.cos(az) * r,
          Z = z + Math.sin(az) * r,
          s = alpha * (0.008 + 0.014 * press) * Math.sin(Math.PI * u);
        sparks.add(
          'chip',
          X,
          h[cell(X, Z)] + 0.04 + u * (0.36 + 0.72 * press),
          Z,
          s,
          s * 1.81,
          s,
          0xffec86,
        );
      }
    }
    sparks.flush();
  }
  return {
    uniforms: { penHeight, pen: { value: pen }, spin: { value: spin }, state: { value: state } },
    aim,
    release,
    update,
    set visible(v: boolean) {
      enabled = v;
      if (!v) fade = 0;
    },
    get visible() {
      return enabled;
    },
  };
}
