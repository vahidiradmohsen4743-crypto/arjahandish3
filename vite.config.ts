import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { weglotPlugin } from '@weglot/translate-react/vite';

export default defineConfig(({ mode }) => {
  const { WEGLOT_API_KEY, API_PROXY_TARGET } = loadEnv(mode, '.', '');
  const apiProxy = {
    '/api': {
      target: API_PROXY_TARGET || 'https://arjahandish3.ir',
      changeOrigin: true,
    },
  };

  return {
    plugins: [
      ...(WEGLOT_API_KEY && mode !== 'test'
        ? [weglotPlugin({ apiKey: WEGLOT_API_KEY, sourceRoot: 'src' })]
        : []),
      react(),
    ],
    server: {
      host: '0.0.0.0',
      port: 3000,
      proxy: apiProxy,
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
      proxy: apiProxy,
    },
  };
});
