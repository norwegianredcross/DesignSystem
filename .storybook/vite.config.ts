import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Keep package output settings in the root vite.config.ts so they never run in Storybook.
export default defineConfig({
  plugins: [react()],
  // Storybook manages assets through staticDirs in main.ts.
  publicDir: false,
});
