import js from '@eslint/js';
import babelParser from '@babel/eslint-parser';
import globals from 'globals';

// 06_Plan 0.5 — the four rules that matter here. Style is Prettier's job.

const noFetchInScreens = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Screens never fetch; content comes through lib/bundle-loader (02_AppFlow §2 rule 1).',
    },
    schema: [],
  },
  create(context) {
    const report = (node) =>
      context.report({
        node,
        message:
          'no-fetch-in-screens: fetch belongs in lib/bundle-loader, never in a screen (02_AppFlow §2 rule 1).',
      });
    return {
      CallExpression(node) {
        const callee = node.callee;
        if (callee.type === 'Identifier' && callee.name === 'fetch') report(node);
        if (
          callee.type === 'MemberExpression' &&
          callee.object.type === 'Identifier' &&
          ['window', 'globalThis', 'self'].includes(callee.object.name) &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'fetch'
        ) {
          report(node);
        }
      },
    };
  },
};

const noProcessEnv = {
  meta: {
    type: 'problem',
    docs: { description: 'Client code never reads process.env (04_TRD §8.2).' },
    schema: [],
  },
  create(context) {
    return {
      MemberExpression(node) {
        if (node.object.type === 'Identifier' && node.object.name === 'process') {
          context.report({
            node,
            message: 'no-process-env: env access is server-only (04_TRD §8.2).',
          });
        }
      },
    };
  },
};

const noDirectIndexedDbInComponents = {
  meta: {
    type: 'problem',
    docs: { description: 'Components go through lib/, never IndexedDB directly (04_TRD §4).' },
    schema: [],
  },
  create(context) {
    const report = (node) =>
      context.report({
        node,
        message: 'no-direct-indexedb-in-components: use a lib/ function instead.',
      });
    return {
      Identifier(node) {
        if (node.name === 'indexedDB') report(node);
      },
      ImportDeclaration(node) {
        const source = node.source.value;
        if (typeof source === 'string' && (source === 'idb' || source.endsWith('/lib/idb')))
          report(node);
      },
    };
  },
};

const noRawHtmlInMarkdown = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Rendered markdown has no raw HTML and no script execution (04_TRD §8.3).',
    },
    schema: [],
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type === 'JSXIdentifier' && node.name.name === 'dangerouslySetInnerHTML') {
          context.report({
            node,
            message: 'no-raw-html-in-markdown: raw HTML is disabled, not filtered (04_TRD §8.3).',
          });
        }
      },
      MemberExpression(node) {
        if (node.property.type === 'Identifier' && node.property.name === 'innerHTML') {
          context.report({
            node,
            message: 'no-raw-html-in-markdown: raw HTML is disabled, not filtered (04_TRD §8.3).',
          });
        }
      },
    };
  },
};

const seerahRules = {
  'no-fetch-in-screens': noFetchInScreens,
  'no-process-env': noProcessEnv,
  'no-direct-indexedb-in-components': noDirectIndexedDbInComponents,
  'no-raw-html-in-markdown': noRawHtmlInMarkdown,
};

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      'docs/**',
      'proposal/**',
      'content/**',
      'design/**',
      'research/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: { parserOpts: { plugins: ['typescript', 'jsx'] } },
      },
    },
    rules: {
      // TypeScript reports undefined names and unused locals; core rules cannot see type-only usage.
      'no-undef': 'off',
      'no-unused-vars': 'off',
    },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { seerah: { rules: seerahRules } },
    rules: {
      'seerah/no-process-env': 'error',
      'seerah/no-raw-html-in-markdown': 'error',
    },
  },
  {
    files: ['apps/web/src/screens/**/*.{ts,tsx}'],
    rules: { 'seerah/no-fetch-in-screens': 'error' },
  },
  {
    files: ['apps/web/src/components/**/*.{ts,tsx}', 'apps/web/src/screens/**/*.{ts,tsx}'],
    rules: { 'seerah/no-direct-indexedb-in-components': 'error' },
  },
  {
    files: [
      'apps/server/src/**/*.{ts,tsx}',
      'packages/*/src/**/*.{ts,tsx}',
      'scripts/**/*.{js,mjs,ts}',
      'tests/**/*.{ts,tsx}',
      'eslint.config.js',
    ],
    languageOptions: { globals: globals.node },
  },
];
