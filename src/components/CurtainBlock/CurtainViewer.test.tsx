import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { GBP_CASE3, overlaid, toNoise } from '../../../test/helpers.ts';
import { COLUMNS, CROP, ROWS } from '../../logic/noise.ts';
import { CurtainViewer } from './CurtainViewer.tsx';

test('重ねて表示を外すと、写真から印が消える', async () => {
  const crop = new ImageData(CROP.width * CROP.scale, CROP.height * CROP.scale);
  await render(<CurtainViewer crop={crop} curtain={{ noise: toNoise(GBP_CASE3), uncertain: new Set() }} />);
  const checkbox = page.getByLabelText('重ねて表示');
  await expect.element(checkbox).toBeChecked();
  await expect.poll(overlaid).toEqual({ left: GBP_CASE3, right: GBP_CASE3 });

  await checkbox.click();
  const none = Array<string>(ROWS).fill(' '.repeat(COLUMNS)).join('\n');
  await expect.poll(overlaid).toEqual({ left: none, right: none });

  await checkbox.click();
  await expect.poll(overlaid).toEqual({ left: GBP_CASE3, right: GBP_CASE3 });
});
