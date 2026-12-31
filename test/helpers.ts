import { page } from 'vitest/browser';
import { COLUMNS, CROP, encode, LEFT, RIGHT, ROWS, TOP } from '../src/logic/noise.ts';

export const GBP_CASE3 = `
........
........
########
###.####
######.#
#######.
###.#.#.
########
####....
####....
#####.##
########
########
########
########
########
########
########
########
########
########
########
........
........`.trim();

export const GOLBAT = 'ゴルバット 40 D6F4F7B9 なまいき 0 0 0 15 18 31';
export const GOLBAT_CODE = '7FF2-5CFE-7BF4-0010';

export const toNoise = (pattern: string) =>
  new Set(pattern.split('\n').flatMap((row, r) => [...row].flatMap((v, c) => (v === '#' ? [encode(r, c)] : []))));

export const overlaid = async () => {
  const base64 = await page.getByRole('img', { name: '補正した窓の写真' }).screenshot({ save: false });
  const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
  context.drawImage(bitmap, 0, 0);
  const read = (toX: (c: number) => number) =>
    Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLUMNS }, (__, c) => {
        const x = ((toX(c) + 0.5 - CROP.x) / CROP.width) * bitmap.width;
        const y = ((TOP + r + 0.5 - CROP.y) / CROP.height) * bitmap.height;
        const color = context.getImageData(x, y, 1, 1).data.slice(0, 3).join();
        return { '200,90,0': '#', '0,80,255': '.' }[color] ?? ' ';
      }).join(''),
    ).join('\n');
  return { left: read((c) => LEFT + c), right: read((c) => RIGHT + COLUMNS - 1 - c) };
};

export const openDialog = () => page.getByRole('button', { name: '3genSearchから入力' }).click();
export const submit = async (text: string) => {
  await page.getByLabelText('3genSearchからコピペ').fill(text);
  await page.getByRole('button', { name: '反映' }).click();
};
export const paste = async (text: string) => {
  await openDialog();
  await submit(text);
};

export const drop = (target: Element, file: File) => {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);
  const event = new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};
