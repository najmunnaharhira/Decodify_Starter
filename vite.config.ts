import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const llmProxy = {
    target: env.FREELLMAPI_URL || 'http://localhost:3001',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/llm/, ''),
    ...(env.AI_PROXY_API_KEY ? { headers: { Authorization: `Bearer ${env.AI_PROXY_API_KEY}` } } : {}),
  };

  return {
    // Relative base keeps the build portable: Vercel, Netlify, GitHub Pages,
    // or even opening `dist/index.html` from disk all work.
    base: './',
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      open: false,
      proxy: { '/llm': llmProxy },
    },
    preview: { proxy: { '/llm': llmProxy } },
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
    },
  };
});
