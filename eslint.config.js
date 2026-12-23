import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const LAYER_HELP = 'See docs/ARCHITECTURE.md for the MVC rules.';

export default defineConfig(
  globalIgnores(['dist', 'node_modules', 'coverage']),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // XSS guard: user text must only reach the page through textContent and DOM nodes.
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Use textContent or DOM nodes so user text is never parsed as HTML.' },
        { property: 'outerHTML', message: 'Use DOM nodes so user text is never parsed as HTML.' },
        { property: 'insertAdjacentHTML', message: 'Use DOM nodes so user text is never parsed as HTML.' },
        { object: 'document', property: 'write', message: 'document.write parses strings as HTML.' },
      ],
      'no-eval': 'error',
      'no-new-func': 'error',
    },
  },

  // Models: pure logic and data. No DOM, no storage, no network, no imports from other layers.
  {
    files: ['src/models/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'fetch', 'XMLHttpRequest', 'WebSocket'].map(
          (name) => ({ name, message: `Models must not use ${name}. ${LAYER_HELP}` }),
        ),
      ],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/views/**', '**/controllers/**'], message: `Models must not depend on views or controllers. ${LAYER_HELP}` }] },
      ],
    },
  },

  // Views: render and report. They may share the models' type definitions, never their code.
  {
    files: ['src/views/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['**/models/**'], allowTypeImports: true, message: `Views may only import types from models. ${LAYER_HELP}` },
            { group: ['**/controllers/**'], message: `Views must not depend on controllers. ${LAYER_HELP}` },
          ],
        },
      ],
    },
  },

  // Controllers: connect views and models, but leave the DOM to the views.
  {
    files: ['src/controllers/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', { name: 'document', message: `Controllers must not touch the DOM. ${LAYER_HELP}` }],
    },
  },
);
