import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import bidServer from './server/bidServer';

export default defineConfig({
  plugins: [react(), bidServer()],
  base: './',
  server: { host: true, port: 5174, open: true, watch: { ignored: ['**/config/**'] } },
});
