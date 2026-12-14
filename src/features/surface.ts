import { halo, haloShader } from './halo';
import * as T from 'three';
import { N, L, Land, R, shoreline } from './land';

const noise = `
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`;
export function surface(scene: T.Scene, land: Land, clock: { value: number }) {
  const { cfg } = land;
  const geo = new T.PlaneGeometry(2 * R, 2 * R, N - 1, N - 1).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position,
    attr = new T.BufferAttribute(new Float32Array(L * 4), 4);
  geo.setAttribute('biome', attr);
  const flow = new T.BufferAttribute(new Float32Array(L * 2), 2);
  geo.setAttribute('current', flow);
  const heights = new Float32Array(L),
    ring = halo(scene, heights);
  const mat = new T.MeshLambertMaterial();
  const palette = cfg.sea.map((s) => new T.Color(s));
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      ...ring.uniforms,
      uT: clock,
      uSea: { value: palette },
      uSand: { value: new T.Color(cfg.sand) },
      uGrass: { value: new T.Color(cfg.grass) },
      uTurf: { value: new T.Color(cfg.turf) },
      uId: { value: land.id },
    });
    s.vertexShader =
      'attribute vec4 biome; attribute vec2 current; varying vec2 drift; varying float cliff;varying vec4 b; varying vec3 wp;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n drift=current; b=biome; wp=position;cliff=1.-abs(normal.y);',
      );
    s.fragmentShader =
      `varying vec2 drift; varying float cliff;varying vec4 b;varying vec3 wp;uniform vec4 pen;uniform vec2 spin,state;uniform float uT,uId,penHeight;uniform vec3 uSea[4],uSand,uGrass,uTurf;
 ${noise}\n` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
 vec2 p=wp.xz;
 float t=uT,grain=hash(floor(p*140.)),a=n(p*2.8),f=n(p*.71);
 float grass=smoothstep(.29,.68,b.y+(a-.5)*.33+(n(p*10.)-.5)*.26);
 vec3 green=mix(uGrass,uTurf,smoothstep(.18,.89,f*.64+.42*a));
 vec3 dry=mix(uSand,green,grass)*( .83+.155*f+.077*a+.09*(grain-.5));
 float shore=b.x+(n(p*3.2)-.5)*.13;
 float tide=.155*sin(t*1.23+p.x*.98+p.y*.74)+.045*sin(t*2.2-p.y*2.3);
 float depth= -shore+tide;
 float rock=smoothstep(.38,.77,cliff)*smoothstep(.34,1.,wp.y);
 float banding=wp.y+f*.42+a*.12;
 vec3 shale=mix(vec3(.18,.117,.129),vec3(.52,.354,.254),.48+.19*sin(banding*9.)+.22*n(p*3.8)+.11*step(.52,fract(3.*banding)));
 dry=mix(dry,shale,rock);
 float river=smoothstep(.0001,.031,b.z);
 float edge=1.-smoothstep(.006,.096,b.z);
 float wetSand=smoothstep(.05,.6,b.y)*(1.-grass);
 float band=sin(p.x*27.+p.y*11.+n(p*2.)*5.+sin(p.y*5.));
 dry*=1.-.12*wetSand-.018*band*(1.-grass);
 float cloudy=smoothstep(.41,.77,n(p*.23+vec2(t*.042,t*.01))*.8+f*.2);
 dry*=mix(vec3(.81,.86,.89),vec3(1.05,1.03,1.),cloudy);
 float sea=1.-smoothstep(-.035,.01,-depth);
 float water=max(river,sea);
 dry*=1.-.14*river*(1.-grass);
 dry*=mix(vec3(.77,.81,.84),vec3(1.),smoothstep(-.19,.56,shore+.08*a));
 if(water>.001){
 vec2 v=p+vec2(.19*sin(p.y*1.9+t),.18*sin(p.x*1.4-t*.8));
 float w=n(v*vec2(4.6,8.)+vec2(t*.31,t*.71)),q=n(v*vec2(2.4,18.)-t*.52);
 float d=max(0.,depth+.18*(f-.5)+.11*(w-.5));
 vec3 ocean=mix(uSea[0],uSea[1],smoothstep(-.05,1.4,d));
 ocean=mix(ocean,uSea[2],smoothstep(.55,4.6,d+.52*f));
 ocean=mix(ocean,uSea[3],smoothstep(3.,10.,d));
 vec3 channel=mix(vec3(.22,.81,.70),vec3(.012,.32,.45),smoothstep(.015,.25,b.z));
 vec3 col=mix(ocean,channel,river*smoothstep(-.7,.2,shore));
 float caustic=pow(1.-abs(n(v*4.+.45*w+t*.22)-.5),16.)*.084;
 col*=.82+.21*w+.13*q+.14*f;
 col+=vec3(.5,.92,.94)*caustic*(1.-smoothstep(.18,3.8,d));
 float reef=smoothstep(.62,.79,n(v*2.14)*.4+n(v*.73)*.6)*smoothstep(.27,1.2,d);
 col=mix(col,vec3(.023,.285,.27),.51*reef);
 float phase=fract(t*.72);
 vec2 velocity=drift/max(.009,length(drift));
 float trail=mix(n((p-velocity*(phase-.5)*.68)*11.),n((p-velocity*(fract(phase+.5)-.5)*.68)*11.),abs(phase-.5)*2.);
 float ff=sin(p.y*17.-t*2.+w*6.+p.x*9.);
 col+=river*b.w*vec3(.56,.73,.72)*smoothstep(.55,.85,trail);
 col+=vec3(.36,.47,.39)*edge*river*(.4+b.w)*smoothstep(.25,.67,w);
 col+=vec3(.17,.22,.21)*river*b.w*smoothstep(.50,.8,q);
 col+=.18*river*smoothstep(.8,1.,ff)*smoothstep(.45,.72,q);
 float foam=(1.-smoothstep(.015,.115+.12*w,depth))*(.6+.4*q)*sea;
 foam+=.45*(1.-smoothstep(.017,.051,abs(depth-.32-.12*w)))*smoothstep(.32,.72,q)*sea;
 col=mix(col,vec3(1.,1.2,1.17),min(1.,foam));
 float glint=smoothstep(1.56,1.83,w+q);
 col+=vec3(.018,.041,.036)*smoothstep(.65,.89,f)*q;
 col*=.94+.09*cloudy;
 if(uId>1.5)col+=vec3(.85,.38,.13)*exp(-.4*pow(abs(p.x+2.+q*2.),2.))*(.15+glint*3.)*sea;
 col+=glint*vec3(.83,.93,.89);
 float vertical=river*smoothstep(.21,.72,cliff);
 float stripes=n(vec2((p.x+p.y)*12.,wp.y*1.8+t*4.3));
 vec3 sheet=mix(vec3(.06,.54,.67),vec3(.91,1.13,1.10),smoothstep(.18,.88,stripes+.19*q));
 col=mix(col,sheet,vertical);
 col+=river*.125*smoothstep(.75,.93,w)*vec3(1.,.88,.55);
 dry=mix(dry,col,water);
 }
 diffuseColor.rgb=dry;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `outgoingLight=mix(outgoingLight,diffuseColor.rgb,water*.78);
 ${haloShader}
 #include <opaque_fragment>`,
        );
  };
  const mesh = new T.Mesh(geo, mat);
  const pick = mesh;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);

  function update() {
    for (let i = 0; i < L; i++) {
      const { coast, turf, wet, castle, ridge, growth, water } = land;
      const y = Math.max(0, (land.gate[i] ? land.gate[i] : water.bed[i]) + wet[i]);
      const g =
        Math.max(turf[i], growth[i]) *
        (1 - Math.max(castle[i], Math.min(1, ridge[i] * 1.8), Math.min(1, land.hole[i] * 1.6)));
      const j = i * 4,
        f = water.flux;
      flow.setXY(i, f[j] - f[j + 1], f[j + 2] - f[j + 3]);
      pos.setY(i, y);
      heights[i] = y;
      attr.setXYZW(
        i,
        coast[i] - 0.05 - 0.34 * land.hole[i],
        g,
        wet[i] > 0.0015 || (wet[i] > 0.00045 && water.speed[i] > 0.016)
          ? Math.min(0.21, 0.046 + wet[i] * 0.55)
          : -0.071,
        water.speed[i],
      );
    }
    pos.needsUpdate = flow.needsUpdate = attr.needsUpdate = true;
    geo.computeVertexNormals();
  }
  update();
  // Extend the same sea past the editable grid, keeping the shore distance continuous.
  const ext = new T.PlaneGeometry(160, 160, 160, 160).rotateX(-Math.PI / 2);
  const ea = new T.BufferAttribute(new Float32Array(ext.attributes.position.count * 4), 4);
  for (let i = 0; i < ea.count; i++) {
    const x = ext.attributes.position.getX(i),
      z = ext.attributes.position.getZ(i);
    ea.setXYZW(i, shoreline(x, z, land.id) - 0.05, 0, 0, 0);
  }
  ext.setAttribute('biome', ea);
  ext.setAttribute('current', new T.BufferAttribute(new Float32Array(ea.count * 2), 2));
  const outerSea = new T.Mesh(ext, mat);
  outerSea.position.y = -0.02;
  scene.add(outerSea);
  return { update, mesh, heights, pick, ring };
}
