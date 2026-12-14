// Finite-volume shallow water on a regular grid. Flux is water depth transferred
// across one shared edge per fixed step. Each transfer debits one cell exactly once.
export class Water {
  size: number;
  bed: Float32Array;
  depth: Float32Array;
  speed: Float32Array;
  flux: Float32Array;
  drains: Uint8Array;
  cells: Int32Array;
  count = 0;
  sources: number[] = [];
  elapsed = 0;
  heads = new Map<number, number>();
  active: Uint8Array;
  // Wet fronts enlist adjoining dry cells only when water reaches their lip.
  activate(i: number) {
    if (!this.active[i]) {
      this.active[i] = 1;
      this.cells[this.count++] = i;
    }
  }
  constructor(readonly side: number) {
    this.size = side * side;
    this.active = new Uint8Array(this.size);
    this.bed = new Float32Array(this.size);
    this.depth = new Float32Array(this.size);
    this.speed = new Float32Array(this.size);
    this.flux = new Float32Array(this.size * 4);
    this.drains = new Uint8Array(this.size);
    this.cells = new Int32Array(this.size);
  }
  clear() {
    this.depth.fill(0);
    this.flux.fill(0);
    this.speed.fill(0);
    this.elapsed = 0;
  }
  advance(dt: number) {
    this.elapsed += Math.min(0.1, dt);
    while (this.elapsed >= 1 / 162) {
      this.elapsed -= 1 / 162;
      this.step();
    }
  }
  step() {
    const { side: n, depth: h, bed: b, flux: f, cells, drains, speed } = this;
    // Fixed pressure spring, sandy-bed losses and an absorbing ocean outlet.
    // The gravel pool exchanges water with groundwater. During a surge the
    // return flow is limited, so a sudden release can still top the banks.
    for (const i of this.sources) {
      const head = b[i] + h[i];
      h[i] +=
        Math.min(0.048, Math.max(0, 0.493 - head) * 0.38) -
        Math.min(h[i], 0.005, Math.max(0, head - 0.525) * 0.055);
    }
    for (const [i, head] of this.heads)
      h[i] += Math.min(0.003, Math.max(0, head - b[i] - h[i]) * 0.24);
    for (let k = 0; k < this.count; k++) {
      const i = cells[k],
        j = 4 * i,
        v = h[i];
      if (v <= 0.00001) {
        f[j] = f[j + 1] = f[j + 2] = f[j + 3] = 0;
        continue;
      }
      const head = v + b[i];
      let out = 0;
      for (let a = 0; a < 4; a++) {
        const m = i + (a === 0 ? 1 : a === 1 ? -1 : a === 2 ? n : -n);
        const dh = head - b[m] - h[m];
        const q = Math.max(0, f[j + a] * 0.934 + 0.186 * Math.min(dh, 0.36));
        if (q > 0 && !this.active[m]) this.activate(m);
        f[j + a] = q;
        out += q;
      }
      if (out > v * 0.86) {
        const scale = (v * 0.86) / out;
        f[j] *= scale;
        f[j + 1] *= scale;
        f[j + 2] *= scale;
        f[j + 3] *= scale;
      }
    }

    for (let k = 0; k < this.count; k++) {
      const i = cells[k],
        j = 4 * i;
      const inQ = f[j + 5] + f[j - 4] + f[j + n * 4 + 3] + f[j - n * 4 + 2],
        out = f[j] + f[j + 1] + f[j + 2] + f[j + 3];
      h[i] = drains[i]
        ? 0
        : Math.max(0, h[i] + inQ - out - (speed[i] > 0.032 ? 0.000022 : 0.000043));
      speed[i] = speed[i] * 0.79 + Math.min(1, (out + inQ) * 13) * 0.21;
    }
  }
}
