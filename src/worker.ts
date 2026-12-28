import wasmUrl from '../wasm/_build/wasm-gc/release/build/curtain-noise.wasm?url';
import { createExtractor, type Image, type Result } from './noise.ts';

export type Response = { ok: true; result: Result } | { ok: false; message: string };

const extractor = fetch(wasmUrl)
  .then((r) => {
    if (!r.ok) throw new Error(`wasmを読み込めません (${r.status})`);
    return r.arrayBuffer();
  })
  .then(createExtractor);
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

self.onmessage = async ({ data: file }: MessageEvent<Blob>) => {
  let response: Response;
  try {
    const photo = await decode(file);
    response = { ok: true, result: (await extractor)(photo) };
  } catch (e) {
    response = {
      ok: false,
      message: e instanceof Error ? e.message : String(e),
    };
  }
  self.postMessage(response);
};
