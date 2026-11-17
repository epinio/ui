import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import yaml from '@rollup/plugin-yaml';


export default defineConfig(({ mode }) => { 
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.EPINIO_API_URL;

  return {
    root: 'standalone',
    plugins: [
      vue({
        template: { compilerOptions: { isCustomElement: (t) => t.startsWith('trailhand-') } },
      }),
      yaml()
    ],
    server: {
        proxy: {
            '/pp': {
              target: 'https://localhost:8005',
              changeOrigin: true,
              secure: false,
            },
            '/api':  { target, changeOrigin: true, secure: false },
            '/wapi': { target, changeOrigin: true, secure: false, ws: true },
        },
    },
  }
});