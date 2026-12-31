import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { DropZone } from './DropZone.tsx';
import { drop } from '../../test/helpers.ts';

const file = new File(['写真'], 'photo.png', { type: 'image/png' });

test('選択したファイルを渡し、選択を残さない', async () => {
  const onOpen = vi.fn<(file: File) => void>();
  await render(<DropZone onOpen={onOpen} />);
  const input = page.getByLabelText('画像を選択');

  await input.upload(file);
  await expect.poll(() => onOpen.mock.calls.map(([f]) => f.name)).toEqual(['photo.png']);
  // 選択を残すと、同じファイルを選び直したときにchangeが起きない
  await expect.element(input).toHaveValue('');
});

test('ドロップしたファイルを渡し、ブラウザでは開かない', async () => {
  const onOpen = vi.fn<(file: File) => void>();
  await render(<DropZone onOpen={onOpen} />);

  const event = drop(page.getByText('画像を選択').element(), file);
  expect(event.defaultPrevented).toBe(true);
  expect(onOpen.mock.calls.map(([f]) => f.name)).toEqual(['photo.png']);
});
