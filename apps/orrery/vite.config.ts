import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error plain JS helper shared by the labs
import { sharedPortalAssets } from '../../scripts/sharedAssets.mjs';

export default defineConfig({
  plugins: [react(), sharedPortalAssets()],
  // relative base so the static build works at /orrery/ or any sub-path
  base: './',
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          katex: ['katex'],
        },
      },
    },
  },
});
