import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { GOLBAT, openDialog, paste, submit } from '../../../test/helpers.ts';
import { EasyInput } from './EasyInput.tsx';

test('読めない行は知らせて渡さず、直して反映すると渡して閉じる', async () => {
  const onSubmit = vi.fn();
  await render(<EasyInput onSubmit={onSubmit} />);
  await paste('ゴルバット 40');
  await expect.element(page.getByRole('alert')).toHaveTextContent('形式が正しくありません');
  await expect.element(page.getByRole('dialog')).toBeVisible();
  expect(onSubmit).not.toHaveBeenCalled();

  await submit(GOLBAT);
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
    species: 'ゴルバット',
    level: '40',
    pid: 'D6F4F7B9',
    ivs: { c: '15', d: '18', s: '31' },
  });
});

test('キャンセルすると渡さず、開き直すと入力欄とエラーが消えている', async () => {
  const onSubmit = vi.fn();
  await render(<EasyInput onSubmit={onSubmit} />);
  await paste('ゴルバット 40');
  await page.getByRole('button', { name: 'キャンセル' }).click();
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();

  await openDialog();
  await expect.element(page.getByLabelText('3genSearchからコピペ')).toHaveFocus();
  await expect.element(page.getByLabelText('3genSearchからコピペ')).toHaveValue('');
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
});

test('ダイアログの外側を押すと閉じる', async () => {
  await render(<EasyInput onSubmit={() => {}} />);
  await openDialog();
  await page.getByLabelText('3genSearchからコピペ').click();
  await expect.element(page.getByRole('dialog')).toBeVisible();

  await page.elementLocator(document.documentElement).click({ position: { x: 5, y: 5 }, force: true });
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
});
