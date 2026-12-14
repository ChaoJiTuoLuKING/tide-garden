import { cascade } from '../features/cascade';
import * as T from 'three';
import { createRuntime, type SceneOptions } from '../runtime/runtime';
import { gsap } from 'gsap';
import { Land, cell } from '../features/land';
import { surface } from '../features/surface';
import { village } from '../features/village';
import { discoveries } from '../features/discovery';
import { surprises } from '../features/surprises';
import { life } from '../features/life';
import { garden } from '../features/garden';
import { brush, stamps, dist, type Mode, type Point, type Stroke } from '../config/scene';
export type Control = {
  mode: Mode;
  size: number;
  level: number;
  color: number;
  yaw: number;
  quiet: boolean;
  audio: boolean;
  command: (action: string) => void;
};
export type Info = {
  found: number;
  count: number;
  length: number;
  replay: boolean;
  message: string;
};
export function load(id: number): Stroke[] {
  try {
    const arr: Stroke[] = JSON.parse(localStorage.getItem('tide-garden-v6-' + id) ?? '[]');
    return arr.filter(
      (o) =>
        ['tree', 'dig', 'erase', 'wall', 'raise', 'smooth', 'pond', 'spring', ...stamps].includes(
          o.mode,
        ) &&
        o.path.length &&
        [o.level, o.size, o.color, o.yaw].every((v) => v === undefined || Number.isFinite(v)) &&
        o.path.every(
          (q) =>
            Array.isArray(q) &&
            q.length === 2 &&
            q.every((v) => Number.isFinite(v) && Math.abs(v) <= 13.99),
        ),
    );
  } catch {
    return [];
  }
}
export async function createScene(
  canvas: HTMLCanvasElement,
  opts: SceneOptions,
  id: number,
  controls: Control,
  report: (s: Info) => void,
) {
  const rt = createRuntime(canvas, opts, { maxPixelRatio: 1.85 });
  try {
    await rt.stage('潮水正在涌入', 15);
    const { scene, renderer, lifetime, size } = rt,
      cam = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 220);
    renderer.toneMapping = T.NoToneMapping;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const sun = new T.DirectionalLight(id === 2 ? 0xffc29a : 0xffedd0, id === 2 ? 2.29 : 2.3);
    sun.position.set(-8.4, id === 2 ? 6 : 11, 4);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -15,
      right: 15,
      top: 15,
      bottom: -15,
      near: 0.1,
      far: 40,
    });
    sun.shadow.mapSize.set(size.width > 800 ? 2048 : 1024, size.width > 800 ? 2048 : 1024);
    sun.shadow.bias = -0.00032;
    sun.shadow.normalBias = 0.021;
    sun.shadow.radius = 4.6;
    scene.add(
      sun,
      new T.HemisphereLight(
        id === 2 ? 0xffdefa : 0xe7f3ff,
        id === 2 ? 0xb8a0d6 : 0xffd1af,
        id === 2 ? 1.61 : 1.57,
      ),
    );
    const rim = new T.DirectionalLight(id === 2 ? 0xff9464 : 0xfff7d7, 0.73);
    rim.position.set(3, 3, -8);
    scene.add(rim);
    const land = new Land(id),
      history = load(id),
      clock = { value: 0 };
    land.rebuild(history);
    const ground = surface(scene, land, clock);
    await rt.stage('种下海岸的花木', 55);
    const refresh = garden(scene, land, ground.heights, clock),
      buildings = village(scene, land, ground.heights, clock),
      fauna = life(scene, land, ground.heights);
    renderer.shadowMap.needsUpdate = true;
    const falls = cascade(scene, land, ground.heights);
    const camera = {
      yaw: 0,
      angle: size.width / size.height < 0.8 ? 0.905 : 0.805,
      zoom: size.width / size.height < 0.8 ? 2.21 : 1.24,
      x: land.cfg.spring[0] * 0.59,
      z: -2.76,
    };
    let span = 1;
    function frame() {
      const { width: w, height: h } = size,
        aspect = w / h;
      span = Math.max(19.7, 21.69 / aspect) / camera.zoom;
      cam.top = span / 2;
      cam.bottom = -cam.top;
      cam.right = cam.top * aspect;
      cam.left = -cam.right;
      const { yaw, angle, x, z } = camera,
        y = 0.62 + (w < 650 ? 0.12 : 0);
      cam.position.set(
        x + 96 * Math.sin(yaw) * Math.cos(angle),
        y + 96 * Math.sin(angle),
        z + 96 * Math.cos(yaw) * Math.cos(angle),
      );
      cam.lookAt(x, y, z);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    }
    rt.onResize(frame);
    let tween: gsap.core.Tween | undefined;
    function home() {
      tween?.kill();
      tween = gsap.to(camera, {
        yaw: 0,
        angle: size.width / size.height < 0.8 ? 0.905 : 0.805,
        zoom: 0.88,
        x: 0,
        z: -1.87,
        ease: 'power3.out',
        duration: 0.55,
        onUpdate: frame,
      });
    }
    lifetime.defer(() => tween?.kill());
    const ring = ground.ring;
    let audio: AudioContext | undefined;
    function note(freq: number, duration = 0.52, delay = 0) {
      if (!controls.audio || !window.AudioContext) return;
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
    let cursor = 0,
      lastSurface = -1;
    let count = 0,
      replay = false,
      index = 0,
      at = 0,
      dirty = false,
      until = 0,
      message = '',
      draw: Stroke | undefined,
      editing = false,
      lastRefresh = 0;
    const journal = 'tide-discoveries-v6-' + id;
    let found = 0;
    try {
      found = Number(localStorage.getItem(journal)) & ((1 << discoveries.length) - 1);
    } catch {}
    function emit(m?: string) {
      if (m !== undefined) {
        message = m;
        until = clock.value + 2.55;
      }
      report({ found, count, length: history.length, replay, message });
    }
    function metrics(sound = true) {
      const n = land.cfg.buds.filter((_, i) => land.open(i)).length;
      if (n !== count) {
        if (sound && n > count) {
          land.cfg.buds.forEach((q, i) => {
            if (land.open(i)) fauna.splash(q, clock.value, 0xffde54, 22);
          });
          note(523);
          note(659, 0.66, 0.14);
          note(784, 0.86, 0.28);
          if (n === 3) note(1047, 1.5, 0.54);
        }
        count = n;
        emit();
      }
    }
    const extra = surprises(
      scene,
      land,
      ground.heights,
      (i) => {
        if (replay || found & (1 << i)) return;
        found |= 1 << i;
        try {
          localStorage.setItem(journal, String(found));
        } catch {}
        if (i === 6) {
          note(784, 0.65);
          note(988, 0.8, 0.12);
          note(1175, 1.25, 0.26);
        } else if (i !== 0) {
          note(660, 0.42);
          note(880, 0.66, 0.14);
        }
        emit(discoveries[i][2]);
      },
      note,
      fauna.splash,
    );
    metrics(false);
    emit();
    function save() {
      try {
        localStorage.setItem('tide-garden-v6-' + id, JSON.stringify(history));
      } catch {
        emit('浏览器未能保存，当前仍可继续游玩');
      }
      emit();
    }
    function rebuild(rows: Stroke[] = history) {
      land.rebuild(rows);
      extra.reset();
      dirty = true;

      metrics(false);
      emit('');
    }
    function stop() {
      replay = false;
      rebuild();
    }
    function finish() {
      if (draw && editing) {
        ring.release();
        history.push(draw);
        save();
      }
      draw = undefined;
      editing = false;
    }
    controls.command = (action) => {
      finish();
      if (action === 'hide') {
        ring.visible = false;
        return;
      }
      if (action === 'mode') {
        ring.visible = false;
        emit('');
        return;
      }
      if (action === 'sound') {
        note(660);
        return;
      }
      if (action === 'home') {
        home();
        return;
      }
      if (replay) {
        stop();
        return;
      }
      if (action === 'undo') {
        history.pop();
        rebuild();
        save();
        note(330);
      }
      if (action === 'reset') {
        history.length = 0;
        found = 0;
        try {
          localStorage.removeItem(journal);
        } catch {}
        rebuild();
        save();
        home();
      }
      if (action === 'play' && history.length) {
        replay = true;
        ring.visible = false;
        index = cursor = 0;
        at = clock.value + 0.65;
        rebuild([]);
        home();
      }
    };
    lifetime.defer(() => {
      controls.command = () => {};
    });
    const ray = new T.Raycaster(),
      uv = new T.Vector2();
    function point(e: PointerEvent) {
      const r = canvas.getBoundingClientRect();
      uv.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      ray.setFromCamera(uv, cam);
      const hit = ray.intersectObject(ground.pick, false)[0]?.point;
      return hit ? ([hit.x, hit.z] as Point) : undefined;
    }
    let old: Point | undefined,
      drag = '',
      pinch = 0;
    let initial: Point | undefined;
    let touch: ReturnType<typeof extra.crops.target>;
    const fingers = new Map<number, Point>();
    function ink(p: Point) {
      if (!draw) return;
      const { mode, path } = draw,
        prior = path.at(-1);
      if (
        prior &&
        (dist(prior, p) < 0.062 ||
          stamps.includes(mode) ||
          mode === 'spring' ||
          (mode === 'tree' && dist(prior, p) < 0.87))
      )
        return;
      const q: Point = [+p[0].toFixed(3), +p[1].toFixed(3)];
      const ok = land.stroke({ ...draw, mode, path: prior ? [prior, q] : [q] }, !!prior);
      if (!ok && !prior) {
        if (mode === 'tree' || mode === 'spring' || stamps.includes(mode))
          emit('离泉眼、花苞和建筑稍远一点再试');
        return;
      }
      if (ok && !editing) note(mode === 'dig' ? 392 : mode === 'castle' ? 659 : 493, 0.26);
      if (ok) {
        if (mode === 'spring')
          emit(
            land.items.some((o) => o.mode === 'spring' && dist(o.p, q) < 0.68)
              ? '山泉涌出来了 · 再点泉眼收起'
              : '已收起泉眼',
          );
        if (mode === 'gate') {
          const gate = land.items.find((o) => o.mode === 'gate' && dist(o.p, q) < 0.94);
          emit(gate?.open ? '水闸打开了' : '已关闸蓄水 · 再点一次开闸');
        }
        editing = true;
        dirty = true;
        fauna.splash(
          q,
          clock.value,
          mode === 'tree'
            ? 0xb7d746
            : mode === 'spring' || land.wet[cell(...q)] > 0.025
              ? 0xb7f6ff
              : 0xffda8c,
          mode === 'castle' ? 26 : 3,
        );
      }
      path.push(q);
    }
    function hover(p?: Point) {
      ring.visible =
        !!p && land.legal(p) && controls.mode !== 'view' && !controls.quiet && !replay && !drag;
      if (!p || !ring.visible) return;
      if (controls.mode === 'gate' || controls.mode === 'bridge')
        ring.aim(p, 0.96, 0.32, controls.yaw);
      else ring.aim(p, brush(controls.mode, controls.size));
    }
    function zoom(k: number) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * k, 0.71, 7.2);
      frame();
    }
    function pan(dx: number, dy: number) {
      const c = Math.cos(camera.yaw),
        s = Math.sin(camera.yaw),
        scale = span / size.height;
      camera.x = T.MathUtils.clamp(
        camera.x - (c * dx + (s * dy) / Math.sin(camera.angle)) * scale,
        -11,
        11,
      );
      camera.z = T.MathUtils.clamp(
        camera.z - (-s * dx + (c * dy) / Math.sin(camera.angle)) * scale,
        -12.5,
        8.8,
      );
      frame();
    }
    lifetime.listen(canvas, 'contextmenu', (e) => e.preventDefault());
    lifetime.listen(
      canvas,
      'wheel',
      (e) => {
        e.preventDefault();
        tween?.kill();
        const rect = canvas.getBoundingClientRect(),
          previous = span;
        zoom(Math.exp(-e.deltaY * 0.0011));
        // Keep the point under the mouse fixed when zooming into distant shores.
        const scale = 1 - previous / span;
        pan(
          (e.clientX - rect.left - rect.width / 2) * scale,
          (e.clientY - rect.top - rect.height / 2) * scale,
        );
        ring.visible = false;
      },
      { passive: false },
    );
    lifetime.listen(canvas, 'pointerdown', (e) => {
      if (replay) return;
      tween?.kill();
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size > 1) {
        const [a, b] = [...fingers.values()];
        pinch = dist(a, b);
        drag = 'pinch';
        touch = undefined;
        if (draw) {
          draw = undefined;
          editing = false;
          rebuild();
        }
        return;
      }
      old = [e.clientX, e.clientY];
      drag =
        e.shiftKey || e.button === 1
          ? 'pan'
          : e.button === 2 || controls.quiet || controls.mode === 'view'
            ? 'orbit'
            : '';
      const p = point(e);
      hover(p);
      if (!drag) {
        draw = {
          mode: controls.mode,
          size: controls.size,
          level: controls.level,
          color: controls.color,
          yaw: controls.yaw,
          path: [],
        };
        if (controls.mode === 'tree' || controls.mode === 'dig' || controls.mode === 'pond') {
          touch = extra.crops.target(([x, z], y, r) => {
            const q = new T.Vector3(x, y, z).project(cam);
            return (
              Math.hypot((q.x - uv.x) * cam.right, (q.y - uv.y) * cam.top) <
              Math.max(r, (span * 13) / size.height)
            );
          });
        }
        initial = p;
        if (p && !touch) ink(p);
      }
    });
    lifetime.listen(canvas, 'pointermove', (e) => {
      const q: Point = [e.clientX, e.clientY];
      if (fingers.has(e.pointerId)) {
        const prev = fingers.get(e.pointerId)!;
        fingers.set(e.pointerId, q);
        if (fingers.size >= 2) {
          const [a, b] = [...fingers.values()],
            d = dist(a, b);
          if (pinch > 0) {
            const rect = canvas.getBoundingClientRect(),
              previous = span;
            zoom(d / pinch);
            const scale = 1 - previous / span;
            pan(
              ((a[0] + b[0] - rect.width) / 2 - rect.left) * scale,
              ((a[1] + b[1] - rect.height) / 2 - rect.top) * scale,
            );
          }
          pinch = d;
          pan((q[0] - prev[0]) / 2, (q[1] - prev[1]) / 2);
          return;
        }
      }
      if (drag && old) {
        const dx = q[0] - old[0],
          dy = q[1] - old[1];
        old = q;
        if (drag === 'pan') pan(dx, dy);
        if (drag === 'orbit') {
          camera.yaw -= dx * 0.006;
          camera.angle = T.MathUtils.clamp(camera.angle + dy * 0.006, 0.43, 1.42);
          frame();
        }
        return;
      }
      const p = point(e);
      hover(p);
      if (touch && old) {
        if (dist(old, q) < 7) return;
        touch = undefined;
        if (initial) ink(initial);
      }
      if (p && draw) ink(p);
    });
    function end(e: PointerEvent) {
      if (touch && draw && e.type === 'pointerup') {
        extra.crops.pick(touch);
        fauna.splash(touch.p, clock.value, touch.apple ? 0xff5136 : 0xff9f1b, 28);
        note(784, 0.3);
        note(1047, 0.46, 0.09);
        emit(touch.apple ? '摘到苹果了，留着水等下一茬' : '收获了南瓜，浇着水还能再长');
      }
      touch = undefined;
      fingers.delete(e.pointerId);
      finish();
      if (!fingers.size) {
        drag = '';
        old = undefined;
      }
      ring.release();
    }
    lifetime.listen(canvas, 'pointerup', end);
    lifetime.listen(canvas, 'pointercancel', end);
    lifetime.listen(canvas, 'lostpointercapture', end);
    lifetime.listen(canvas, 'pointerleave', () => {
      ring.visible = false;
    });
    await rt.stage('打开花园', 94);
    rt.start((dt, time, frameNo) => {
      clock.value = time;
      if (message && time > until) emit('');
      if (replay && time >= at) {
        if (index < history.length) {
          const { mode, path } = history[index],
            duration = Math.min(1.15, 14 / history.length);
          const end = Math.min(
            path.length,
            cursor + Math.max(1, Math.ceil((path.length * dt) / Math.max(0.02, duration * 0.7))),
          );
          land.stroke(
            { ...history[index], mode, path: path.slice(Math.max(0, cursor - 1), end) },
            cursor > 0,
          );
          cursor = end;
          dirty = true;
          if (cursor === path.length) {
            cursor = 0;
            index++;
            at = time + duration * 0.39;
          }
        } else if (time > at + 3.6) {
          stop();
        }
      }
      if (dirty) {
        land.solve();
      }
      land.tick(dt);

      if (dirty || time - lastSurface > 1 / 32) {
        lastSurface = time;
        ground.update();
        metrics();
        if (dirty) buildings.updateSand();
        if (time - lastRefresh > 0.092 || (dirty && !draw)) {
          refresh();
          lastRefresh = time;

          renderer.shadowMap.needsUpdate = true;
        }

        dirty = false;
      }
      falls(time);
      ring.update(dt, time, !!draw, camera.yaw);
      buildings.animate(time);
      extra.animate(dt, time, fauna.animate(time));
      renderer.render(scene, cam);
      if (frameNo === 1) canvas.dataset.sceneReady = 'true';
    });
    return { dispose: rt.dispose };
  } catch (e) {
    rt.dispose();
    throw e;
  }
}
