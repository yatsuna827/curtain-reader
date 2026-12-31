import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { CopyButton } from './CopyButton.tsx';

test('コピーしたことを知らせて、元の表示に戻る', async () => {
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  await render(<CopyButton onClick={() => '模様'} />);

  await page.getByRole('button', { name: 'テキストでコピー' }).click();
  expect(writeText).toHaveBeenCalledExactlyOnceWith('模様');
  await expect.element(page.getByRole('button', { name: 'コピーしました' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'テキストでコピー' })).toBeVisible();
});

test('コピーに失敗したら知らせる', async () => {
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error());
  await render(<CopyButton onClick={() => '模様'} />);

  await page.getByRole('button', { name: 'テキストでコピー' }).click();
  await expect.element(page.getByRole('button', { name: 'コピーできませんでした' })).toBeVisible();
});
