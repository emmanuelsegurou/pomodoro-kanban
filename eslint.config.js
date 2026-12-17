import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Resolver configuración recomendada de react-hooks en formato flat
const reactHooksPreset = reactHooks.configs.flat?.recommended ??
  reactHooks.configs['recommended-latest'] ?? {
    plugins: {
      'react-hooks': reactHooks
    },
    rules: reactHooks.configs.recommended.rules
  };

const reactHooksConfigs = Array.isArray(reactHooksPreset) ? reactHooksPreset : [reactHooksPreset];

export default tseslint.config(
  // Ignorar carpetas generadas y dependencias externas
  {
    ignores: ['dist', 'node_modules', 'coverage']
  },
  // Reglas estrictas para archivos TypeScript y TSX
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, ...reactHooksConfigs],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser
    },
    rules: {
      // Prohibir `any` explícito y usos de `console.*` olvidados
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': 'error'
    }
  }
);
