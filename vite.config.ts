import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';
import { getAppConfig } from './config/app';

const appConfig = getAppConfig();

export default defineConfig({
  server: {
    port: appConfig.port,
    host: '0.0.0.0',
    hmr: {
      port: appConfig.hmrPort,
      clientPort: appConfig.clientPort,
    },
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      $api: resolve(__dirname, './src/api'),
      $utils: resolve(__dirname, './src/utils'),
      $typings: resolve(__dirname, './src/typings'),
    },
  },
  define: {
    API_END_POINT: `'${appConfig.apiEndPoint}'`,
  },
});
