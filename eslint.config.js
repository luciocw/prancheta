import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

const semDefault = {
  selector: 'ExportDefaultDeclaration',
  message: 'Use exportações nomeadas.',
};

export default tseslint.config(
  {
    ignores: [
      'scripts/**/*.mjs',
      '**/dist',
      'dev-dist',
      'node_modules',
      'tools',
      'src/data/gerado',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-restricted-syntax': ['error', semDefault],
    },
  },
  {
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-*', 'react/*'], message: 'O motor não importa React.' },
            {
              group: ['zustand', 'zustand/*', 'idb', 'comlink', 'i18next'],
              message: 'O motor é TypeScript puro.',
            },
            {
              group: ['**/ui/**', '**/state/**', '**/worker/**'],
              message: 'O motor não depende da interface.',
            },
          ],
        },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use o Rng com semente.' },
        { object: 'Date', property: 'now', message: 'O motor não lê relógio.' },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: 'O motor não lê relógio.' },
        { name: 'window', message: 'O motor não usa DOM.' },
        { name: 'document', message: 'O motor não usa DOM.' },
        { name: 'localStorage', message: 'O motor não usa armazenamento.' },
        { name: 'indexedDB', message: 'O motor não usa armazenamento.' },
      ],
    },
  },
  {
    files: [
      'vite.config.ts',
      'prototipos/leilao/vite.config.ts',
      'playwright.config.ts',
      'playwright.loja.config.ts',
      'vitest.config.ts',
      'vitest.calibragem.config.ts',
      'vitest.longo.config.ts',
      'eslint.config.js',
    ],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['eslint.config.js'],
    ...tseslint.configs.disableTypeChecked,
  },
);
