export type Image = {
  width: number;
  height: number;
  /** RGBの3バイト */
  data: Uint8Array;
};
export const toImageData = ({ width, height, data }: Image): ImageData => {
  const image = new ImageData(width, height);
  for (let i = 0; i < width * height; i++) image.data.set([data[i * 3], data[i * 3 + 1], data[i * 3 + 2], 255], i * 4);
  return image;
};

// カーテンの位置 (ゲーム画面の座標)
export const LEFT = 32;
export const RIGHT = 56;
export const TOP = 40;

export const ROWS = 24;
export const COLUMNS = 8;

/** 画面に表示する、窓を正面から見た形に補正した切り抜き。範囲はゲーム画面の座標 */
export const CROP = { x: 28, y: 38, width: 40, height: 28, scale: 12 };

export type Curtain = {
  noise: Set<number>;
  uncertain: Set<number>;
};

export const encode = (row: number, col: number) => col + row * 8;
export const decode = (code: number): [row: number, col: number] => [Math.floor(code / 8), code % 8];

export const table = (s: Set<number>): boolean[][] =>
  Array.from({ length: 24 }, (_, r) => Array.from({ length: 8 }, (_, c) => s.has(encode(r, c))));

if (import.meta.vitest) {
  const { test, expect } = import.meta.vitest;

  test('encode/decode', () => {
    for (let i = 0; i < 8 * 24; i++) {
      const [row, col] = decode(i);
      expect(encode(row, col)).toBe(i);
    }
  });
}
