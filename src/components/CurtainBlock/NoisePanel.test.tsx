import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { COLUMNS, encode, ROWS } from '../../logic/noise.ts';
import { NoisePanel } from './NoisePanel.tsx';

test('色と自信のなさをドットの名前で伝え、押したドットの位置を渡す', async () => {
  const onToggle = vi.fn<(r: number, c: number) => void>();
  const curtain = { noise: new Set([encode(20, 6)]), uncertain: new Set([encode(20, 6), encode(1, 2)]) };
  await render(<NoisePanel curtain={curtain} onToggle={onToggle} />);

  expect(page.getByRole('button').elements()).toHaveLength(ROWS * COLUMNS);
  await expect.element(page.getByRole('button', { name: /^1行1列 / })).toHaveAccessibleName('1行1列 透明');
  await expect.element(page.getByRole('button', { name: /^2行3列 / })).toHaveAccessibleName('2行3列 透明 要確認');
  const black = page.getByRole('button', { name: /^21行7列 / });
  await expect.element(black).toHaveAccessibleName('21行7列 黒 要確認');
  await expect.element(black).toHaveAttribute('aria-pressed', 'true');

  await black.click();
  expect(onToggle).toHaveBeenCalledExactlyOnceWith(20, 6);
});
