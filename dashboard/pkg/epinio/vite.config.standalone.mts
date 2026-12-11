import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import yaml from '@rollup/plugin-yaml';


export default defineConfig(({ mode }) => { 
  const env = loadEnv(mode, process.cwd(), '');
  const epinio = env.EPINIO_API;
  // const jetstream = env.JETSTREAM_API;
  // if (!epinio || !jetstream) throw new Error('Set EPINIO_API and JETSTREAM_API');
  if (!epinio) throw new Error('Set EPINIO_API');


  return {
    root: 'src',
    envDir: process.cwd(),
    plugins: [
      vue({
        template: { compilerOptions: { isCustomElement: (t) => t.startsWith('trailhand-') } },
      }),
      yaml()
    ],
    server: {
      proxy: {
        // '/pp':   { target: jetstream, changeOrigin: true, secure: false, ws: true },
        '/api':  { target: epinio, changeOrigin: true, secure: false },
        '/wapi': { target: epinio, changeOrigin: true, secure: false, ws: true },
      },
    },
  }
});