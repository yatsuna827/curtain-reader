export type Image = {
  width: number;
  height: number;
  /** RGBの3バイト */
  data: Uint8Array;
};

// カーテンの位置 (ゲーム画面の座標)
export const LEFT = 32,
  RIGHT = 56,
  TOP = 40,
  ROWS = 24,
  COLUMNS = 8;

/** 画面に表示する、窓を正面から見た形に補正した切り抜き。範囲はゲーム画面の座標 */
export const CROP = { x: 28, y: 38, width: 40, height: 28, scale: 12 };

export type Result = {
  /** [行][左カーテン基準の列]。trueが黒 */
  noise: boolean[][];
  /** 判定に自信がないドット */
  uncertain: boolean[][];
  crop: Image;
};

type Exports = {
  allocate(width: number, height: number): void;
  set_pixel(index: number, rgb: number): void;
  extract(): number;
  score(): number;
  is_noise(row: number, column: number): number;
  is_uncertain(row: number, column: number): number;
  crop_pixel(x: number, y: number): number;
};

export type Extractor = (photo: Image) => Result;

export const createExtractor = async (wasm: BufferSource): Promise<Extractor> => {
  const { instance } = await WebAssembly.instantiate(wasm);
  const api = instance.exports as unknown as Exports;
  const table = <T>(f: (row: number, column: number) => T) =>
    Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLUMNS }, (_, c) => f(r, c)));

  return ({ width, height, data }) => {
    api.allocate(width, height);
    for (let i = 0, j = 0; i < width * height; i++, j += 3)
      api.set_pixel(i, (data[j] << 16) | (data[j + 1] << 8) | data[j + 2]);
    if (!api.extract()) {
      throw new Error(
        `窓が見つかりません (相関 ${api.score().toFixed(3)})。左の窓と部屋の左端が写っているか、傾きやピンぼけがないか確認してください`,
      );
    }
    const noise = table((r, c) => !!api.is_noise(r, c));
    const uncertain = table((r, c) => !!api.is_uncertain(r, c));
    const crop: Image = {
      width: CROP.width * CROP.scale,
      height: CROP.height * CROP.scale,
      data: new Uint8Array(CROP.width * CROP.height * CROP.scale ** 2 * 3),
    };
    for (let y = 0, i = 0; y < crop.height; y++)
      for (let x = 0; x < crop.width; x++, i += 3) {
        const rgb = api.crop_pixel(CROP.x + (x + 0.5) / CROP.scale, CROP.y + (y + 0.5) / CROP.scale);
        crop.data[i] = rgb >> 16;
        crop.data[i + 1] = rgb >> 8;
        crop.data[i + 2] = rgb;
      }
    api.allocate(0, 0); // 写真の領域を解放する
    return { noise, uncertain, crop };
  };
};
