import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { GBP_CASE3, GOLBAT, GOLBAT_CODE, paste, toNoise } from '../../../test/helpers.ts';
import { encode } from '../../logic/noise.ts';
import { AnalysisBlock } from './index.tsx';

const golbatNoise = toNoise(GBP_CASE3);
golbatNoise.add(encode(10, 5));
golbatNoise.delete(encode(14, 4));

const moves = () => [2, 3, 4].map((n) => (page.getByLabelText(`わざ${n}`).element() as HTMLSelectElement).value);

test('模様と個体からコードを求めて、追加を押すと渡す', async () => {
  const onAddCode = vi.fn<(code: string) => void>();
  await render(<AnalysisBlock noise={golbatNoise} onAddCode={onAddCode} />);
  await paste(GOLBAT);
  await expect.element(page.getByText(GOLBAT_CODE)).toBeVisible();

  await page.getByRole('button', { name: '追加' }).click();
  expect(onAddCode).toHaveBeenCalledExactlyOnceWith(GOLBAT_CODE);
});

test('入力する前は、エメラルド、男、モンスターボール、持ち物なしにしておく', async () => {
  await render(<AnalysisBlock noise={null} onAddCode={() => {}} />);
  await expect.element(page.getByRole('combobox', { name: 'バージョン' })).toHaveDisplayValue('エメラルド');
  await expect.element(page.getByRole('combobox', { name: 'ボール' })).toHaveDisplayValue('モンスターボール');
  await expect.element(page.getByRole('combobox', { name: '持ち物' })).toHaveDisplayValue('なし');
  await expect.element(page.getByLabelText('男')).toBeChecked();
});

test('必須の項目が欠けているか、正しくない間は求めない', async () => {
  await render(<AnalysisBlock noise={golbatNoise} onAddCode={() => {}} />);
  await paste(GOLBAT);
  for (const [label, invalid, valid] of [
    ['性格値', '', 'd6f4f7b9'],
    ['性格値', 'xyz', 'd6f4f7b9'],
    ['出会ったレベル', '101', '40'],
    ['C', '32', '15'],
    ['D', '', '18'],
    ['S', '-1', '31'],
  ]) {
    await page.getByLabelText(label).fill(invalid);
    await expect.element(page.getByText(GOLBAT_CODE)).not.toBeInTheDocument();
    await page.getByLabelText(label).fill(valid);
    await expect.element(page.getByText(GOLBAT_CODE)).toBeVisible();
  }
});

test('模様より先に、1項目ずつ入力してもよい', async () => {
  const { rerender } = await render(<AnalysisBlock noise={null} onAddCode={() => {}} />);
  await page.getByRole('combobox', { name: '種族' }).selectOptions('ゴルバット');
  await page.getByLabelText('出会ったレベル').fill('40');
  await page.getByLabelText('性格値').fill('D6F4F7B9');
  await page.getByLabelText('C').fill('15');
  await page.getByLabelText('D').fill('18');
  await page.getByLabelText('S').fill('31');
  await expect.element(page.getByText(GOLBAT_CODE)).not.toBeInTheDocument();

  await rerender(<AnalysisBlock noise={golbatNoise} onAddCode={() => {}} />);
  await expect.element(page.getByText(GOLBAT_CODE)).toBeVisible();
});

test('模様と矛盾する入力を知らせる', async () => {
  await render(<AnalysisBlock noise={new Set()} onAddCode={() => {}} />);
  await paste('ゴルバット 40 FFFF0000 なまいき 0 0 0 15 18 31');
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent('模様と入力が矛盾しています。読み取り結果と入力を確認してください');
});

test('貼り付けた行で各項目を埋める', async () => {
  await render(<AnalysisBlock noise={null} onAddCode={() => {}} />);
  await paste('ゴニョニョ\t36\t2175576E\tなまいき\t24\t27\t8\t8\t29\t27');
  await expect.element(page.getByRole('combobox', { name: '種族' })).toHaveValue('ゴニョニョ');
  await expect.element(page.getByLabelText('出会ったレベル')).toHaveValue(36);
  await expect.element(page.getByLabelText('性格値')).toHaveValue('2175576E');
  await expect.element(page.getByLabelText('C')).toHaveValue(8);
  await expect.element(page.getByLabelText('D')).toHaveValue(29);
  await expect.element(page.getByLabelText('S')).toHaveValue(27);
  expect(moves()).toEqual(['ふみつけ', 'いやなおと', 'ほえる']);
});

test('読めない行を貼り付けても、入力済みの項目を変えない', async () => {
  await render(<AnalysisBlock noise={null} onAddCode={() => {}} />);
  await paste(GOLBAT);
  await paste('ゴルバット 40');
  await expect.element(page.getByRole('alert')).toBeVisible();
  await expect.element(page.getByLabelText('性格値')).toHaveValue('D6F4F7B9');
});

test('種族かレベルを変えると、わざを選び直す', async () => {
  await render(<AnalysisBlock noise={null} onAddCode={() => {}} />);
  await page.getByRole('combobox', { name: '種族' }).selectOptions('ゴルバット');
  await page.getByLabelText('出会ったレベル').fill('40');
  expect(moves()).toEqual(['つばさでうつ', 'あやしいひかり', 'エアカッター']);

  // ほかの項目を変えても、手で選んだわざは残る
  await page.getByLabelText('わざ4').selectOptions('はたく');
  await page.getByRole('combobox', { name: 'ボール' }).selectOptions('スーパーボール');
  expect(moves()).toEqual(['つばさでうつ', 'あやしいひかり', 'はたく']);

  await page.getByRole('combobox', { name: '種族' }).selectOptions('コイキング');
  await page.getByLabelText('出会ったレベル').fill('5');
  expect(moves()).toEqual(['', '', '']);
});
