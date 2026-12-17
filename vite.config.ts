import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración principal de Vite para compilar y servir la SPA React + TypeScript
export default defineConfig({
  plugins: [react()]
});
