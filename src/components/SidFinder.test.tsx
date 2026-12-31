import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { SidFinder } from './SidFinder.tsx';

const renderFinder = async (codes: string[]) => {
  const onAdd = vi.fn<(code: string) => void>();
  const onRemove = vi.fn<(code: string) => void>();
  await render(<SidFinder open codes={codes} onAdd={onAdd} onRemove={onRemove} onToggle={() => {}} />);
  return { onAdd, onRemove };
};
const input = page.getByRole('textbox', { name: 'コード' });
const addCode = async (text: string) => {
  await input.fill(text);
  await page.getByRole('button', { name: '追加' }).click();
};

test('候補が残る間は桁ごとに並べる', async () => {
  await renderFinder(['7FF2-5CFE-7BF4-0010', '78FF-0400-075F-747F']);
  const digits = page.getByRole('list', { name: '候補' }).getByRole('listitem');
  expect(digits.elements().map((e) => e.textContent)).toEqual([
    '1桁目: 1 2 3 4 8 9 A B E',
    '2桁目: 5',
    '3桁目: 6 7 9 B D',
    '4桁目: B',
  ]);
});

test('1つに絞れたら10進と16進で表示する', async () => {
  await renderFinder(['4000-2000-1000-0800']);
  await expect.element(page.getByText('04660 (0x1234)')).toBeVisible();
});

test('矛盾するコードを知らせ、削除を押すとそのコードを渡す', async () => {
  const { onRemove } = await renderFinder(['4000-2000-1000-0800', '8000-2000-1000-0800']);
  await expect.element(page.getByRole('alert')).toHaveTextContent('すべてのコードに当てはまる裏IDがありません');

  await page.getByRole('button', { name: '8000-2000-1000-0800を削除' }).click();
  expect(onRemove).toHaveBeenCalledExactlyOnceWith('8000-2000-1000-0800');
});

test('入力したコードを大文字にして渡し、入力欄を空にする', async () => {
  const { onAdd } = await renderFinder([]);
  await addCode('78ff-0400-075f-747f');
  await expect.element(input).toHaveValue('');
  expect(onAdd).toHaveBeenCalledExactlyOnceWith('78FF-0400-075F-747F');
});

test('読めないコードは知らせて、渡さない', async () => {
  const { onAdd } = await renderFinder([]);
  await addCode('4000');
  await expect.element(page.getByRole('alert')).toHaveTextContent('形式が正しくありません');
  await expect.element(input).toHaveValue('4000');
  expect(onAdd).not.toHaveBeenCalled();

  await input.fill('');
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
});
