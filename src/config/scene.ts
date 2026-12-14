export type Point = [number, number];
export type Mode =
  | 'dig'
  | 'wall'
  | 'castle'
  | 'tree'
  | 'erase'
  | 'view'
  | 'tower'
  | 'keep'
  | 'gate'
  | 'bridge'
  | 'flag'
  | 'raise'
  | 'smooth'
  | 'spring'
  | 'pond';
export type Stroke = {
  mode: Mode;
  path: Point[];
  size?: number;
  level?: number;
  color?: number;
  yaw?: number;
};
export interface Island {
  name: string;
  spring: Point;
  buds: Point[];
  wheel: Point;
  patch: Point;
  shells: Point[];
  fort: Point;
  mill: Point;
  trees: string[];
  grass: string;
  turf: string;
  sand: string;
  sea: string[];
  rocks: string[];
  seed: number;
}
export const islands: Island[] = [
  {
    name: '风铃浅湾',
    spring: [-2.35, -1.6],
    buds: [
      [1, -1.2],
      [-3.65, 1.68],
      [2.28, 2.05],
    ],
    shells: [
      [-3.65, 4.41],
      [4.86, 3.81],
    ],
    fort: [6.05, -1.65],
    wheel: [4.4, 0.62],
    patch: [-5.99, 1.44],
    mill: [-4.52, -2.15],
    trees: ['#609b45', '#95c751', '#47884a', '#b3cf50', '#599f56'],
    grass: '#acce51',
    turf: '#66ad57',
    sand: '#ffdf9f',
    sea: ['#b8e8d0', '#3cbfc0', '#2089a7', '#195989'],
    rocks: ['#867871', '#b19c87', '#887d78', '#d1b698'],
    seed: 22,
  },
  {
    name: '樱雨小洲',
    spring: [2.35, -1.92],
    buds: [
      [-1.05, -1.58],
      [3.62, 1.37],
      [-2.5, 2.18],
    ],
    shells: [
      [-4.4, 3.95],
      [3.6, 4.45],
    ],
    fort: [-6.04, -1.65],
    wheel: [-4.8, 0.36],
    patch: [5.82, 1.18],
    mill: [4.45, -2.15],
    trees: ['#fe9eaf', '#fa92a1', '#ffcccb', '#f68ba3', '#ffe2d3'],
    grass: '#ccdb75',
    turf: '#72ba85',
    sand: '#fee1c2',
    sea: ['#c1e9dc', '#61c7cb', '#567fbe', '#5a619e'],
    rocks: ['#908088', '#9a8b96', '#b9a0a0', '#ddc4b9'],
    seed: 65,
  },
  {
    name: '暮光灯岬',
    spring: [0.4, -2.13],
    buds: [
      [-2.36, -0.82],
      [3.2, 0.15],
      [-1.6, 2.35],
    ],
    shells: [
      [-2.5, 4.94],
      [4.69, 3.82],
    ],
    fort: [-5.78, -0.35],
    wheel: [4.55, 0.1],
    patch: [-4.38, 3.13],
    mill: [2.83, -2.54],
    trees: ['#cd4f34', '#fb7930', '#f69d28', '#ffd247', '#b8482f'],
    grass: '#debb54',
    turf: '#ad973f',
    sand: '#ffc789',
    sea: ['#ffc398', '#c28291', '#655d90', '#363867'],
    rocks: ['#796070', '#8a6362', '#a37573', '#d6906b'],
    seed: 93,
  },
];
export const tools: Mode[] = ['dig', 'wall', 'castle', 'tree', 'erase', 'view'];
export const labels = ['地形', '筑堤', '沙堡', '种树', '抹平', '视角'];
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const sat = (x: number) => Math.max(0, Math.min(1, x));
export function smooth(a: number, b: number, x: number) {
  const k = sat((x - a) / (b - a));
  return k * k * (3 - 2 * k);
}
export function dist([x, z]: Point, [u, v]: Point) {
  return Math.hypot(x - u, z - v);
}

export const stamps: Mode[] = ['castle', 'tower', 'keep', 'flag', 'gate', 'bridge'];
export const flags = [0xe95937, 0x26a8a6, 0xffb625, 0x8a68d7];
export const radii: Partial<Record<Mode, number>> = {
  castle: 1,
  tower: 0.33,
  keep: 0.38,
  gate: 0.45,
  bridge: 0.4,
  flag: 0.12,
  tree: 0.4,
  spring: 0.42,
};
export function brush(mode: Mode, size = 1) {
  return (
    (radii[mode] ??
      (mode === 'pond'
        ? 1.09
        : mode === 'dig'
          ? 0.49
          : mode === 'wall'
            ? 0.31
            : mode === 'erase'
              ? 0.62
              : 1.02)) * (radii[mode] ? 1 : size)
  );
}
export const groups: Partial<Record<Mode, Mode[]>> = {
  dig: ['dig', 'pond', 'raise', 'spring', 'smooth'],
  castle: ['tower', 'keep', 'gate', 'bridge', 'flag', 'castle'],
};
export const names: Partial<Record<Mode, string>> = {
  dig: '河道',
  pond: '挖塘',
  spring: '泉眼',
  raise: '堆山',
  smooth: '整平',
  tower: '圆塔',
  keep: '方塔',
  gate: '水闸',
  bridge: '木桥',
  flag: '旗帜',
  castle: '整堡',
};
