import * as T from 'three';
import { createRuntime, type SceneOptions } from '../runtime/runtime';
import { gsap } from 'gsap';
import { Valley, type Plot } from './basin';
import { Earth, encode, decode, radius, type Snapshot, type Brush } from './earth';
import { hamlet } from './hamlet';
import { type Build } from './town';
import { key, keyX, keyZ } from './navigation';
import { works } from './works';
import { type Point } from '../config/scene';
import { paddies } from './paddies';
import { landscape } from './landscape';
import { life } from './life';
import { random } from '../config/scene';
export type Control = Brush & {
  village: boolean;
  build: Build;
  quest: boolean;
  audio: boolean;
  quiet: boolean;
  rain: boolean;
  command: (s: string) => void;
};
export type Stats = {
  count: number;
  people: number;
  served: number;
  replay: boolean;
  harvest: number;
  undo: boolean;
  hint: string;
};
const saveKey = 'tide-yunling-v4';
const clamp = T.MathUtils.clamp;
export async function createTerrace(
  canvas: HTMLCanvasElement,
  opts: SceneOptions,
  ctrl: Control,
  report: (data: Stats) => void,
) {
  const rt = createRuntime(canvas, opts, { fov: 39, far: 260, maxPixelRatio: 1.6 });
  const { camera, scene, renderer, size, lifetime } = rt;
  try {
    await rt.stage('云雾散开，山泉入田', 21);
    const v = new Valley(),
      history: Snapshot[] = [],
      earth = new Earth(v);
    const original = earth.snapshot();
    let replay: Snapshot | undefined,
      cursor = 0,
      nextFrame = 0,
      count = 0;
    try {
      const s = localStorage.getItem(saveKey);
      if (s) earth.restore(decode(s));
      else {
        const legacy = localStorage.getItem('tide-yunling-v3');
        if (legacy) {
          v.restore(JSON.parse(legacy));
          earth.restore(new Earth(v).snapshot());
        }
      }
    } catch {
      earth.restore(original);
    }
    function save() {
      try {
        localStorage.setItem(saveKey, encode(replay ?? earth.snapshot()));
      } catch {
        if (!lifetime.disposed) say('浏览器存储空间不足，当前仍可游玩');
      }
    }
    lifetime.defer(save);
    lifetime.listen(window, 'pagehide', save);
    renderer.toneMapping = T.NoToneMapping;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const sun = new T.DirectionalLight(0xffe2ad, 2.48);
    sun.position.set(-32, 44, -18);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -41,
      right: 41,
      bottom: -40,
      top: 40,
      near: 0.4,
      far: 110,
    });
    sun.shadow.mapSize.setScalar(2048);
    sun.shadow.normalBias = 0.024;
    sun.shadow.bias = -0.00021;
    sun.shadow.radius = 3;
    const sky = new T.HemisphereLight(0xe7f7ff, 0xffdbbd, 1.53);
    scene.add(sun, sky);
    const fog = new T.Fog(0xfff1d5, 39, 100);
    scene.fog = fog;
    scene.background = fog.color;
    const climate = {
      time: { value: 0 },
      rain: { value: 0 },
      focus: { value: -2 },
      zoom: { value: 1 },
    };
    const water = paddies(scene, v, climate, earth);
    lifetime.defer(water.dispose);
    const orchard = landscape(scene, v, climate);
    const farmers = life(scene, v, climate, water.tex, earth);
    const builds = works(scene, earth),
      village = hamlet(scene, earth),
      town = earth.town;
    const villageStart = { x: 0, z: 31.5, yaw: 0.28, angle: 0.54, d: size.width < 600 ? 28 : 26.5 };
    let farmTimer = 3;
    function travel() {
      const goal = ctrl.village ? villageStart : start;
      gsap.to(view, { ...goal, duration: 1.05, overwrite: true, ease: 'power3.inOut' });
      sun.target.position.z = ctrl.village ? 30 : 0;
      sun.position.z = sun.target.position.z - 18;
      renderer.shadowMap.needsUpdate = true;
    }
    scene.add(sun.target);
    orchard(earth);
    water.update(farmers.cuts);
    renderer.shadowMap.needsUpdate = true;
    const drops: number[] = [],
      rng = random(775);
    for (let i = 0; i < 4100; i++) {
      const x = rng() * 73 - 36,
        y = rng() * 24,
        z = rng() * 64 - 32;
      drops.push(x, y, z, x, y, z);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(drops, 3));
    const rain = new T.LineSegments(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...climate },
        vertexShader: `uniform float time;
 void main(){vec3 p=position;p.y=mod(p.y-time*10.,24.);p.y-=mod(float(gl_VertexID),2.)*.26;p.x-=p.y*.19;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform float rain;void main(){gl_FragColor=vec4(.85,.95,1.,rain*.36);}`,
      }),
    );
    scene.add(rain);
    const start = { x: 0, z: 0, yaw: 0.29, angle: 0.415, d: 43 };
    const view = { ...(ctrl.village ? villageStart : start) };
    if (ctrl.village) {
      sun.target.position.z = 30;
      sun.position.z = 12;
    }
    function aim() {
      const { angle, d, x, z, yaw } = view;
      const y = clamp(4.96 - z * 0.294, -0.16, 9.9);
      camera.position.set(
        x + Math.sin(yaw) * Math.cos(angle) * d,
        y + d * Math.sin(angle),
        z + Math.cos(yaw) * Math.cos(angle) * d,
      );
      camera.lookAt(x, y, z);
      camera.updateMatrixWorld();
      fog.near = d + 5;
      fog.far = d + 42;
    }
    aim();
    const ray = new T.Raycaster(),
      ndc = new T.Vector2();
    function hit(x: number, y: number) {
      ndc.set((x * 2) / size.width - 1, 1 - (y * 2) / size.height);
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects([...water.picks, water.banks], false)[0];
      if (!h) return;
      const id =
        h.object === water.banks
          ? water.bankEnd.findIndex((end) => end > (h.faceIndex ?? -1))
          : h.object.userData.plot;
      if (id >= 0) return { id, point: h.point };
    }
    let message = '',
      until = 0,
      selected: Plot | undefined,
      last = '',
      lastSave = 0;
    function status() {
      const p = selected,
        job = farmers.current();
      const detail = p
        ? '第 ' +
          (p.row + 1) +
          ' 级 · 水深 ' +
          (p.depth * 100).toFixed(1) +
          ' cm · ' +
          (!p.rice
            ? '空田'
            : p.rice === 1
              ? '稻熟了'
              : p.depth <= 0.012
                ? '缺水'
                : p.depth >= 0.205
                  ? '积水'
                  : '生长 ' + Math.floor(p.rice * 100) + '%')
        : '';
      const hint =
        climate.time.value < until
          ? message
          : job && !ctrl.village
            ? job.depth > 0.115
              ? '收割暂停 · 水太深，请先挖河排水'
              : '村民正在收割 ' + Math.round(farmers.cuts[job.id] * 100) + '%'
            : detail;
      const people = town.population(v.harvest),
        served = town.mills.length;
      const code = [hint, people, served, v.harvest, history.length, count, !!replay].join('|');
      if (code !== last) {
        report({
          count,
          people,
          served,
          replay: !!replay,
          harvest: v.harvest,
          undo: !!history.length,
          hint,
        });
        last = code;
      }
    }
    function say(s: string) {
      message = s;
      until = climate.time.value + 2.1;
      status();
    }
    const ring = new T.Mesh(
      new T.RingGeometry(0.938, 1, 64).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.91,
        depthTest: false,
        depthWrite: false,
      }),
    );
    ring.renderOrder = 10;
    ring.visible = false;
    scene.add(ring);
    let audio: AudioContext | undefined;
    function note(freq: number, duration = 0.52, delay = 0) {
      if (!ctrl.audio || !window.AudioContext) return;
      audio ??= new AudioContext();
      if (audio.state === 'suspended') void audio.resume().catch(() => {});
      const o = audio.createOscillator(),
        g = audio.createGain(),
        t = audio.currentTime + delay;
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.066, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + duration + 0.01);
    }
    lifetime.defer(() => {
      if (audio) void audio.close();
    });

    const paintModes = ['dig', 'pond', 'wall', 'raise', 'erase', 'smooth', 'tree'];
    let townDirty = false,
      previousLot = -1;
    const touched = new Set<number>();
    let pending: Snapshot | undefined,
      prior: Point | undefined,
      changed = false,
      dirty = false;
    function refresh() {
      if (townDirty) {
        town.resolve();
        village.rebuild();
        townDirty = false;
        dirty = false;
        renderer.shadowMap.needsUpdate = true;
        return;
      }

      water.notches();
      orchard(earth);
      builds.rebuild();
      farmers.replant();
      renderer.shadowMap.needsUpdate = true;
      dirty = false;
    }
    function restore(state: Snapshot) {
      earth.restore(state);
      village.rebuild();
      townDirty = false;
      farmers.restore();
      refresh();
      water.update(farmers.cuts);
      selected = undefined;
      climate.focus.value = -2;
    }
    function remember(s: Snapshot) {
      history.push(s);
      if (history.length > 40) history.shift();
      save();
      status();
    }
    function stop() {
      if (!replay) return;
      restore(replay);
      replay = undefined;
      status();
    }
    function finish(cancel = false) {
      if (pending && changed) {
        if (cancel) restore(pending);
        else {
          if (dirty) refresh();
          remember(pending);
        }
      }
      if (changed && ctrl.village && !cancel && previousLot >= 0) {
        const lot = town.map.get(previousLot);
        if (lot && lot.type !== 'road' && lot.type !== 'grove' && !town.paths.has(previousLot))
          say('还没通路 · 连接到桥头后村民就会入住');
        else if (lot?.type === 'house')
          say(
            lot.height === 3
              ? '三层瞭望楼落成'
              : lot.height + ' 层民居 · 全村 ' + town.population(v.harvest) + ' 人',
          );
      }
      touched.clear();
      previousLot = -1;
      prior = undefined;
      pending = undefined;
      changed = false;
    }
    function ink(x: number, y: number) {
      if (ctrl.village) {
        if (ctrl.quiet || replay || ctrl.build === 'view') {
          village.hide();
          return;
        }
        const k = village.hit(camera, x / size.width, y / size.height);
        if (k < 0 || !pending || touched.has(k)) return;
        const apply = (i: number) => {
          if (touched.has(i)) return;
          touched.add(i);
          if (town.edit(i, ctrl.build)) {
            if (!changed) note(493, 0.23);
            townDirty = changed = dirty = true;
            until = 0;
          }
        };
        if (previousLot >= 0 && ctrl.build === 'road') {
          let i = keyX(previousLot),
            j = keyZ(previousLot);
          const a = keyX(k),
            b = keyZ(k);
          while (i !== a || j !== b) {
            if (Math.abs(a - i) > Math.abs(b - j)) i += Math.sign(a - i);
            else j += Math.sign(b - j);
            apply(key(i, 0, j));
          }
        } else apply(k);
        previousLot = k;
        return;
      }

      const h = hit(x, y);
      ring.visible = !!h && !ctrl.quiet && !replay && ctrl.mode !== 'view';
      if (!h) {
        prior = undefined;
        return;
      }
      ring.position.copy(h.point);
      ring.scale.setScalar(radius(ctrl));
      ring.material.color.set(ctrl.mode === 'dig' || ctrl.mode === 'pond' ? 0x89faff : 0xfff2a1);
      if (!pending) return;
      const p = v.fields[h.id],
        u = h.point.x,
        q: Point = [u, h.point.z];
      if (prior && Math.hypot(prior[0] - u, prior[1] - q[1]) < 0.067) return;
      let edit = false;
      if (ctrl.mode === 'tree') {
        const spot = clamp(u, p.left + 0.34, p.right - 0.34);
        if (
          !p.trees.some((t) => Math.abs(t - spot) < 0.88) &&
          earth.lip[earth.index(p.id, spot, 1)] >= 0.24
        ) {
          p.trees.push(spot);
          edit = true;
        }
      } else edit = earth.paint(ctrl, prior ?? q, q);
      prior = q;
      if (edit) {
        if (!changed) note(ctrl.mode === 'dig' ? 392 : 493, 0.24);
        dirty = changed = true;
        until = 0;
        selected = undefined;
        climate.focus.value = -2;
      }
    }
    function act(x: number, y: number) {
      const h = hit(x, y);
      if (!h) return say('请选择梯田范围内的位置');
      const p = v.fields[h.id],
        u = h.point.x;
      const before = earth.snapshot();
      let msg = '';
      switch (ctrl.mode) {
        case 'supply': {
          const n = earth.feed(p, u);
          if (!n) return say(p.row ? '这条水路已挖通' : '第一层由山渠供水');
          msg = '已引水 · 挖通 ' + n + ' 层田埂';
          break;
        }
        case 'rice':
          if (!p.rice) {
            if (p.depth < 0.018) return say('田里太干，先引水');
            if (p.depth > 0.18) return say('水太深，先挖河排水');
            p.rice = 0.22;
            msg = '已插秧 · 保持浅水，等稻子变金黄';
          } else {
            if (p.rice < 1) {
              selected = p;
              climate.focus.value = p.id;
              until = 0;
              status();
              return;
            }
            if (farmers.current()) return say('村民还在忙，等这一块割完');
            if (p.depth > 0.115) return say('先挖河排水，降至 11.5 cm 再收');
            farmers.begin(p);
            msg = '开始收割';
          }
          break;

        default:
          msg = earth.place(ctrl, p.id, u, h.point.z);
          if (!msg) return say('这里太挤了，换个位置吧');
      }
      if (ctrl.mode === 'rice') {
        selected = p;
        climate.focus.value = p.id;
      }
      note(659, 0.35);
      refresh();
      remember(before);
      say(msg);
    }
    ctrl.command = (s) => {
      finish();
      ring.visible = false;
      village.hide();
      if (s === 'play') {
        if (replay) stop();
        else if (history.length) {
          replay = earth.snapshot();
          cursor = 0;
          nextFrame = 0;
          status();
        }
        return;
      }
      if (replay) return;
      if (s === 'travel') {
        village.hide();
        selected = undefined;
        until = 0;
        climate.focus.value = -2;
        travel();
        status();
        return;
      }
      if (s === 'grow') {
        const before = earth.snapshot(),
          n = town.grow();
        if (n) {
          village.rebuild();
          renderer.shadowMap.needsUpdate = true;
          remember(before);
          note(587);
          note(783, 0.5, 0.2);
        }
        say(n ? '已新增 ' + n + ' 块村地 · 小路自动接到桥头' : '河谷已经建满了，点民居可以加层');
        return;
      }
      if (s === 'sound') {
        note(587);
        return;
      }
      if (s === 'home') {
        gsap.to(view, {
          ...(ctrl.village ? villageStart : start),
          duration: 0.76,
          overwrite: true,
          ease: 'power3.out',
        });
        return;
      }
      if (s === 'mode') {
        until = 0;
        selected = undefined;
        climate.focus.value = -2;
        status();
        return;
      }
      if (s === 'weather') {
        say(ctrl.rain ? '山雨来了 · 水满会漫过溢流口' : '雨停了 · 山渠继续引水');
        return;
      }
      if (s !== 'undo' && s !== 'reset') return;
      const state = s === 'undo' ? history.pop() : original;
      if (!state) return;
      if (s === 'reset') history.length = 0;
      restore(state);
      selected = undefined;
      climate.focus.value = -2;
      save();
      say(s === 'undo' ? '已撤销' : '梯田已重置');
    };
    lifetime.defer(() => {
      gsap.killTweensOf(view);
      ctrl.command = () => {};
    });
    const points = new Map<number, T.Vector2>();
    let gesture: 'draw' | 'tap' | 'pan' | 'orbit' | 'pinch' | 'idle' = 'idle';
    const anchor = new T.Vector2();
    function pan(dx: number, dy: number) {
      const k = (view.d * 0.71) / size.height,
        co = Math.cos(view.yaw),
        si = Math.sin(view.yaw);
      view.x = clamp(view.x - k * (dx * co + dy * si), -29, 29);
      view.z = clamp(view.z - k * (dy * co - dx * si) * 1.36, -21, 50);
    }
    function zoom(r: number) {
      view.d = clamp(view.d * r, 6, 62);
    }
    lifetime.listen(canvas, 'contextmenu', (e) => e.preventDefault());
    lifetime.listen(
      canvas,
      'wheel',
      (e) => {
        e.preventDefault();
        gsap.killTweensOf(view);
        zoom(Math.exp(e.deltaY * 0.0013));
      },
      { passive: false },
    );
    lifetime.listen(canvas, 'pointerdown', (e) => {
      if (replay) return;
      gsap.killTweensOf(view);
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
      anchor.set(e.clientX, e.clientY);
      ring.visible = false;
      if (points.size > 1) {
        finish(true);
        gesture = 'pinch';
        return;
      }
      gesture =
        e.shiftKey || e.button === 1
          ? 'pan'
          : e.button === 2 ||
              ctrl.quiet ||
              (ctrl.village ? ctrl.build === 'view' : ctrl.mode === 'view')
            ? 'orbit'
            : ctrl.village
              ? 'draw'
              : paintModes.includes(ctrl.mode)
                ? 'draw'
                : 'tap';
      if (gesture === 'draw') {
        pending = earth.snapshot();
        ink(e.clientX, e.clientY);
      }
    });
    lifetime.listen(canvas, 'pointermove', (e) => {
      if (replay) return;
      const pt = points.get(e.pointerId);
      if (!pt) {
        if (!points.size && e.pointerType === 'mouse') ink(e.clientX, e.clientY);
        return;
      }
      const next = new T.Vector2(e.clientX, e.clientY),
        delta = next.clone().sub(pt);
      if (points.size === 2) {
        const other = [...points.values()].find((a) => a !== pt)!;
        zoom(Math.max(6, pt.distanceTo(other)) / Math.max(6, next.distanceTo(other)));
        pan(delta.x / 2, delta.y / 2);
      } else if (gesture === 'orbit') {
        view.yaw = clamp(view.yaw - delta.x * 0.005, -1.03, 1.03);
        view.angle = clamp(view.angle + delta.y * 0.004, 0.31, 1.31);
      } else if (gesture === 'pan') pan(delta.x, delta.y);
      else if (gesture === 'draw') {
        const steps = Math.max(1, Math.min(35, Math.ceil(delta.length() / 28)));
        for (let j = 1; j <= steps; j++)
          ink(pt.x + (delta.x * j) / steps, pt.y + (delta.y * j) / steps);
      } else if (gesture === 'tap' && next.distanceTo(anchor) > 8) gesture = 'pan';
      pt.copy(next);
    });
    function end(e: PointerEvent) {
      if (!points.has(e.pointerId)) return;
      points.delete(e.pointerId);
      if (e.type === 'pointerup' && !replay) {
        if (gesture === 'tap') act(e.clientX, e.clientY);
        if (gesture === 'draw') {
          if (pending && !changed && ctrl.village && previousLot < 0)
            say('桥北是梯田 · 点顶部「云岭梯田」去挖河');
          finish();
        }
        village.hide();
      } else finish(true);
      gesture = points.size ? 'pinch' : 'idle';
      ring.visible = false;
    }
    lifetime.listen(canvas, 'pointerup', end);
    lifetime.listen(canvas, 'lostpointercapture', end);
    lifetime.listen(canvas, 'pointercancel', end);
    lifetime.listen(canvas, 'pointerleave', () => {
      ring.visible = false;
      village.hide();
    });
    const clear = new T.Color(0xe4f6f4),
      storm = new T.Color(0xb6ced6);
    rt.start((dt, t, frame) => {
      climate.time.value = t;
      aim();
      const wet = (climate.rain.value = T.MathUtils.damp(
        climate.rain.value,
        Number(ctrl.rain),
        3,
        dt,
      ));
      rain.visible = wet > 0.01;
      sun.intensity = 2.48 - 1.63 * wet;
      fog.color.copy(clear).lerp(storm, wet);
      if (replay && t >= nextFrame) {
        if (cursor < history.length) {
          restore(history[cursor++]);
          nextFrame = t + 0.79;
        } else stop();
      }
      if (dirty) refresh();
      if (dt > 0) earth.advance(dt, ctrl.rain);
      const blooms = builds.animate(t, ctrl.quest);
      if (blooms > count) note(784, 0.55);
      count = blooms;
      village.animate(t);
      if (
        ctrl.village &&
        !pending &&
        !replay &&
        town.mills.length &&
        town.homes.length &&
        !farmers.current() &&
        t >= farmTimer
      ) {
        const ripe = v.fields
          .filter((p) => p.rice === 1 && p.depth <= 0.115)
          .sort((a, b) => a.area - b.area)[0];
        if (ripe) {
          farmers.begin(ripe);
          if (!history.length) say('磨坊已开工 · 村民上山收稻了');
        } else {
          const wet = v.fields.find((p) => !p.rice && p.depth >= 0.018 && p.depth <= 0.14);
          if (wet) wet.rice = 0.22;
        }
        farmTimer = t + 14;
      }
      if (farmers.update(dt)) {
        save();
        say('稻谷入仓 · 收获 3 捆');
      }
      water.update(farmers.cuts);
      if (!pending && !replay && t - lastSave > 10) {
        lastSave = t;
        save();
      }
      if (frame % 6 === 1) status();
      renderer.render(scene, camera);
      if (frame === 1) canvas.dataset.sceneReady = 'true';
    });
    return { dispose: rt.dispose };
  } catch (e) {
    rt.dispose();
    throw e;
  }
}
