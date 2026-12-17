import { defineConfig } from 'vitest/config';

// Configuración de Vitest para pruebas unitarias en entorno Node
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    // Permite que `npm run test` pase antes de crear pruebas unitarias
    passWithNoTests: true
  }
});
