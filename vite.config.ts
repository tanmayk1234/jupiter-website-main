import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Vite 6's default browser target. Vite 7 raised its default to Safari 16 /
  // Chrome 107; this keeps the build working on older iPhones (iOS 14-15).
  build: { target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'] },
});
