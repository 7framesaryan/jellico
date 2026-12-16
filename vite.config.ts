import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// `base` keeps every address relative, so the finished `dist` folder works wherever it is put.
export default defineConfig({ base: './', plugins: [react()], build: { target: 'es2022' } });
