import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Keep the REACT_APP_ prefix so existing .env files keep working. Vite only
  // embeds variables with this prefix, and only the ones the code reads.
  envPrefix: 'REACT_APP_',
  server: { port: 3000 },
  // firebase.json serves build/, so deploy commands stay the same.
  build: {
    outDir: 'build',
    sourcemap: false,
    rollupOptions: {
      output: {
        // Long-lived vendor chunks: an app deploy doesn't invalidate the
        // browser's cached copy of Firebase or React.
        manualChunks(id) {
          if (id.includes('node_modules/@firebase/') || id.includes('node_modules/firebase/')) return 'firebase';
          if (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'react';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{js,jsx,ts,tsx}'],
    setupFiles: ['src/setupTests.js'],
    coverage: { include: ['src/**/*.{js,jsx,ts,tsx}'], exclude: ['src/**/*.test.*', 'src/__mocks__/**', 'src/main.jsx'] },
  },
});
