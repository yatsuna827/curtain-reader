import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react({ compiler: true }), tailwindcss()],
  test: {
    projects: [
      { test: { name: 'unit', include: ['src/**/*.test.ts'], includeSource: ['src/**/*.{ts,tsx}'] } },
      {
        extends: true,
        // テスト中に依存が見つかるとページが再読み込みされるので、先に列挙しておく
        optimizeDeps: {
          include: ['cn', 'comlink', 'react-dom/client'],
          exclude: ['vitest-browser-react/pure'],
        },
        test: {
          name: 'browser',
          include: ['{src,test}/**/*.test.tsx'],
          setupFiles: ['test/setup.ts'],
          expect: { poll: { timeout: 10_000 } },
          testTimeout: 30_000,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            viewport: { width: 1280, height: 900 },
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
  define: {
    'import.meta.vitest': 'undefined',
  },
});
