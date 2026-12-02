import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({ plugins: [react(), tailwindcss()], build: { outDir: 'dist-temp', rollupOptions: { input: fileURLToPath(new URL('./temp.html', import.meta.url)) } } });
