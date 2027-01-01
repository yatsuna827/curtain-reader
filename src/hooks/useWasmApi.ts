import { wrap } from 'comlink';
import { useRef } from 'react';

import type { Read } from '../worker';
import WasmWorker from '../worker.ts?worker';

export const useWasmApi = () => {
  const controller = useRef<AbortController>(null);

  const read = async (file: File) => {
    controller.current?.abort();
    controller.current = new AbortController();
    const { signal } = controller.current;

    const w = new WasmWorker();

    try {
      const result = await Promise.race([
        wrap<Read>(w)(file),
        new Promise<never>((_, reject) => {
          w.onerror = (e) => reject(new Error(e.message || '処理中にエラーが起きました'));
          signal.onabort = () => reject(signal.reason);
        }),
      ]);

      return result;
    } finally {
      w.terminate();
    }
  };

  return { read };
};
