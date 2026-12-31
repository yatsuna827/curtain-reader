import { expose } from 'comlink';
import wasmUrl from '../wasm/_build/wasm-gc/release/build/curtain-noise.wasm?url';
import { CROP, encode, type Image } from './logic/noise.ts';

type Exports = {
  allocate(width: number, height: number): void;
  set_pixel(index: number, rgb: number): void;
  extract(): number;
  score(): number;
  is_noise(row: number, column: number): number;
  is_uncertain(row: number, column: number): number;
  crop_pixel(x: number, y: number): number;
};

const extractor = fetch(wasmUrl)
  .then((r) => {
    if (!r.ok) throw new Error(`wasmを読み込めません (${r.status})`);
    return r.arrayBuffer();
  })
  .then(async (wasm: BufferSource) => {
    const { instance } = await WebAssembly.instantiate(wasm);
    const api = instance.exports as unknown as Exports;
    function* collect<T>(f: (row: number, column: number) => T) {
      for (let row = 0; row < 24; row++) {
        for (let col = 0; col < 8; col++) {
          if (f(row, col)) yield encode(row, col);
        }
      }
    }

    return ({ width, height, data }: Image) => {
      api.allocate(width, height);
      for (let i = 0, j = 0; i < width * height; i++, j += 3)
        api.set_pixel(i, (data[j] << 16) | (data[j + 1] << 8) | data[j + 2]);
      if (!api.extract()) {
        throw new Error(
          `窓が見つかりません (相関 ${api.score().toFixed(3)})。左の窓と部屋の左端が写っているか、傾きやピンぼけがないか確認してください`,
        );
      }

      const noise = Array.from(collect((r, c) => !!api.is_noise(r, c)));
      const uncertain = Array.from(collect((r, c) => !!api.is_uncertain(r, c)));
      const crop: Image = {
        width: CROP.width * CROP.scale,
        height: CROP.height * CROP.scale,
        data: new Uint8Array(CROP.width * CROP.height * CROP.scale ** 2 * 3),
      };
      for (let y = 0, i = 0; y < crop.height; y++) {
        for (let x = 0; x < crop.width; x++, i += 3) {
          const rgb = api.crop_pixel(CROP.x + (x + 0.5) / CROP.scale, CROP.y + (y + 0.5) / CROP.scale);
          crop.data[i] = rgb >> 16;
          crop.data[i + 1] = rgb >> 8;
          crop.data[i + 2] = rgb;
        }
      }
      api.allocate(0, 0); // 写真の領域を解放する

      return { noise, uncertain, crop };
    };
  });
extractor.catch(() => {}); // 失敗は画像を処理するときに報告する

const decode = async (file: Blob): Promise<Image> => {
  // Exifの回転は既定で適用される
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('画像を開けません。PNGかJPEGで試してください');
  });
  const { width, height } = bitmap;
  const context = new OffscreenCanvas(width, height).getContext('2d', {
    willReadFrequently: true,
  })!;
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const rgba = context.getImageData(0, 0, width, height).data;
  const data = new Uint8Array(width * height * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4) {
    data[j++] = rgba[i];
    data[j++] = rgba[i + 1];
    data[j++] = rgba[i + 2];
  }
  return { width, height, data };
};

type Result = {
  noise: number[];
  uncertain: number[];
  crop: Image;
};
const read = async (file: Blob): Promise<Result> => {
  const photo = await decode(file);
  return (await extractor)(photo);
};
export type Read = typeof read;

expose(read);
