// 内部の構成を変えても壊れないように、Appだけを描画し、roleとラベルと表示文言だけを手がかりに操作する。
// Workerとwasmも本物を動かす。1つのコンポーネントで完結する動作は、コンポーネントごとのテストで確かめる。
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { App } from '../src/App.tsx';
import { COLUMNS, ROWS } from '../src/logic/noise.ts';
import gbpBase from '../wasm/photos/testdata/gbp_base.png?url';
import gbpCase3 from '../wasm/photos/testdata/gbp_case3.png?url';
import iphoneCase5 from '../wasm/photos/testdata/iphone_case5.png?url';
import { drop, GBP_CASE3, GOLBAT, GOLBAT_CODE, overlaid, paste } from './helpers.ts';

const BLANK = Array<string>(ROWS).fill('........').join('\n');

const load = async (url: string) => new File([await (await fetch(url)).blob()], 'photo.png', { type: 'image/png' });
const upload = (file: File) => page.getByLabelText('画像を選択').upload(file);

const dot = (row: number, column: number) => page.getByRole('button', { name: new RegExp(`^${row}行${column}列 `) });
const pattern = () => {
  const grid = Array.from({ length: ROWS }, () => Array<string>(COLUMNS).fill('?'));
  for (const button of page.getByRole('button', { name: /^\d+行\d+列/ }).elements()) {
    const [, r, c] = button.getAttribute('aria-label')!.match(/^(\d+)行(\d+)列/)!;
    grid[Number(r) - 1][Number(c) - 1] = button.getAttribute('aria-pressed') === 'true' ? '#' : '.';
  }
  return grid.map((row) => row.join('')).join('\n');
};
const expectPattern = (expected: string) => expect.poll(pattern).toBe(expected);

const addedCodes = () =>
  page
    .getByRole('list', { name: 'コード一覧' })
    .getByRole('listitem')
    .elements()
    .map((e) => e.querySelector('span')!.textContent);

beforeEach(async () => {
  await render(<App />);
});

describe('写真の読み取り', () => {
  test('読み込む前は結果を表示しない', async () => {
    await expect.element(page.getByRole('heading', { name: 'カーテンリーダー' })).toBeVisible();
    await expect.element(page.getByRole('img')).not.toBeInTheDocument();
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
  });

  test('選択した写真の模様を表示する', async () => {
    await upload(await load(gbpCase3));
    await expectPattern(GBP_CASE3);
    await expect.element(page.getByText('読み取り中…')).not.toBeInTheDocument();
  });

  test('ドロップした写真を読み取り、その間は読み取り中と表示する', async () => {
    drop(page.getByText('画像を選択').element(), await load(gbpCase3));
    await expect.element(page.getByText('読み取り中…')).toBeVisible();
    await expectPattern(GBP_CASE3);
  });

  test('枠の外にドロップしても、ブラウザで画像が開かない', async () => {
    const event = drop(page.getByRole('heading', { name: 'カーテンリーダー' }).element(), await load(gbpCase3));
    expect(event.defaultPrevented).toBe(true);
    await expect.element(page.getByText('読み取り中…')).not.toBeInTheDocument();
  });

  test('読み取り中に別の写真を選ぶと、後の写真の結果だけを表示する', async () => {
    // 先の写真のほうが大きく、時間がかかる
    const [first, second] = [await load(iphoneCase5), await load(gbpBase)];
    const target = page.getByText('画像を選択').element();
    drop(target, first);
    drop(target, second);
    await expectPattern(BLANK);
    await expect.element(page.getByText('読み取り中…')).not.toBeInTheDocument();
    // 先の写真の結果が遅れて届いても上書きしない
    await new Promise((resolve) => setTimeout(resolve, 4000));
    expect(pattern()).toBe(BLANK);
  });

  test('失敗したら理由を表示し、続けて別の写真を読み取れる', async () => {
    await upload(new File(['画像ではない'], 'broken.png', { type: 'image/png' }));
    await expect.element(page.getByRole('alert')).toHaveTextContent('画像を開けません。PNGかJPEGで試してください');

    const canvas = new OffscreenCanvas(480, 320);
    canvas.getContext('2d');
    const blank = await canvas.convertToBlob();
    await upload(new File([blank], 'blank.png', { type: 'image/png' }));
    await expect.element(page.getByRole('alert')).toMatchTextContent(/^窓が見つかりません/);

    await upload(await load(gbpCase3));
    await expectPattern(GBP_CASE3);
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
  });

  test('自信がないドットに要確認と付ける', async () => {
    await upload(await load(iphoneCase5));
    await expect.element(dot(21, 7)).toHaveAccessibleName('21行7列 黒 要確認');
    await expect.element(dot(1, 1)).toHaveAccessibleName('1行1列 透明');
  });
});

test('ドットを押すと反転し、写真に重ねた印とコピーする内容にも反映される', async () => {
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  await upload(await load(gbpCase3));
  await expectPattern(GBP_CASE3);
  expect(await overlaid()).toEqual({ left: GBP_CASE3, right: GBP_CASE3 });

  await dot(1, 2).click();
  await expect.element(dot(1, 2)).toHaveAccessibleName(/^1行2列 黒/);
  const edited = GBP_CASE3.replace('........', '.#......');
  await expectPattern(edited);
  expect(await overlaid()).toEqual({ left: edited, right: edited });

  await page.getByRole('button', { name: 'テキストでコピー' }).click();
  expect(writeText).toHaveBeenCalledExactlyOnceWith(edited);

  await dot(1, 2).click();
  await expect.element(dot(1, 2)).toHaveAccessibleName(/^1行2列 透明/);
  await expectPattern(GBP_CASE3);
});

describe('裏IDの特定', () => {
  test('写真、手修正、個体の入力から求めたコードを追加して、ペインを開く', async () => {
    const add = page.getByRole('button', { name: '追加', exact: true });
    // 写真より先に入力した個体も使われる
    await paste(GOLBAT);
    await upload(await load(gbpCase3));
    await expectPattern(GBP_CASE3);
    await expect.element(page.getByText(GOLBAT_CODE)).not.toBeInTheDocument();
    await dot(11, 6).click();
    await dot(15, 5).click();
    await expect.element(page.getByText(GOLBAT_CODE)).toBeVisible();
    expect(addedCodes()).toEqual([]);

    await add.click();
    await expect.poll(addedCodes).toEqual([GOLBAT_CODE]);

    await page.getByText('裏IDを特定').click();
    await expect.poll(addedCodes).toEqual([]);
    await add.click();
    await expect.poll(addedCodes).toEqual([GOLBAT_CODE]);
  });

  test('ペインでコードを追加、削除できて、同じコードは重ねて追加しない', async () => {
    const input = page.getByRole('textbox', { name: 'コード' });
    const addCode = async (text: string) => {
      await input.fill(text);
      await page.getByRole('button', { name: '追加', exact: true }).click();
      await expect.element(input).toHaveValue('');
    };
    await expect.element(input).not.toBeInTheDocument();
    await page.getByText('裏IDを特定').click();

    await addCode('4000-2000-1000-0800');
    await addCode('8000-2000-1000-0800');
    await addCode('8000-2000-1000-0800');
    expect(addedCodes()).toEqual(['4000-2000-1000-0800', '8000-2000-1000-0800']);
    await expect.element(page.getByRole('alert')).toBeVisible();

    await page.getByRole('button', { name: '8000-2000-1000-0800を削除' }).click();
    await expect.poll(addedCodes).toEqual(['4000-2000-1000-0800']);
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
    await expect.element(page.getByText('04660 (0x1234)')).toBeVisible();
  });
});
