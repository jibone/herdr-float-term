import js from '@eslint/js';
import sonarjs from 'eslint-plugin-sonarjs';
import globals from 'globals';

const DRIVER = 'mods/float-term';
const BAR = 'mods/float-term-bar';
// Each mod's View: the one class allowed anywhere, its method count bounded.
// The driver has init, render, toggle and start; the bar adds a button helper.
const VIEWS = [`${DRIVER}/main.js`, `${BAR}/main.js`];
const SOURCES = ['**/*.js', '**/*.mjs'];
const TESTS = ['test/**', '**/test/**'];
const NODE = ['tools/**', 'eslint.config.js', ...TESTS];
const MAX_VIEW_METHODS = 8;

// The host gives mods a little more than the language: localStorage, shared
// by a mod and its props.
const HOST_GLOBALS = { localStorage: 'readonly' };

const banned = (selector, message) => ({ selector, message });
const NO_CLASSES = [
  banned('ClassDeclaration', 'functions, not classes: the one class is the View in each main.js'),
  banned('ClassExpression', 'functions, not classes: the one class is the View in each main.js'),
  banned('ThisExpression', 'no this outside the View: pass what a function needs'),
];
const THIN_VIEW = banned(`ClassBody > MethodDefinition:nth-child(${MAX_VIEW_METHODS + 1})`,
  `the View keeps at most ${MAX_VIEW_METHODS} methods: a bigger one wants a helper file`);

export default [
  { ignores: ['node_modules/**', '**/fixtures/**', '**/*.d.ts', 'docs/**'] },
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' } },
  { files: SOURCES, ...js.configs.recommended },
  {
    files: SOURCES,
    plugins: { sonarjs },
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: HOST_GLOBALS },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      // The host hands every callback a cx, used or not: leaving it out of a
      // signature is not the mod's choice.
      'no-unused-vars': ['error', { ignoreRestSiblings: true, argsIgnorePattern: '^(cx|_.*)$', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      'prefer-const': 'error',
      'no-var': 'error',
      'no-shadow': ['error', { allow: ['cx'] }],
      'no-param-reassign': ['error', { props: false }],
      'no-nested-ternary': 'error',
      'no-else-return': 'error',
      'consistent-return': 'error',
      'no-duplicate-imports': 'error',
      'no-useless-return': 'error',
      'no-useless-concat': 'error',
      'no-lonely-if': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',
      curly: ['error', 'multi-line'],
      'default-param-last': 'error',
      'no-implicit-coercion': ['error', { boolean: false }],
      'no-restricted-syntax': ['error', ...NO_CLASSES],
      'sonarjs/no-identical-functions': 'error',
      'sonarjs/no-duplicate-string': ['error', { threshold: 3 }],
      'sonarjs/no-collapsible-if': 'error',
      'sonarjs/no-inverted-boolean-check': 'error',
      'sonarjs/prefer-immediate-return': 'error',
      'sonarjs/no-redundant-jump': 'error',
      'sonarjs/no-small-switch': 'error',
      'sonarjs/no-all-duplicated-branches': 'error',
      'sonarjs/no-identical-conditions': 'error',
    },
  },
  { files: NODE, languageOptions: { ecmaVersion: 'latest', globals: { ...globals.node } } },
  {
    // Size and complexity hold everywhere but the tests.
    files: SOURCES,
    ignores: [...TESTS],
    rules: {
      'max-lines': ['error', { max: 300 }],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true }],
      // 18: the bar's render walks every part of the row it draws.
      complexity: ['error', 18],
      'max-depth': ['error', 4],
      'max-params': ['error', 5],
      'max-statements': ['error', 25],
      'max-nested-callbacks': ['error', 3],
      'sonarjs/cognitive-complexity': ['error', 15],
    },
  },
  {
    files: TESTS,
    rules: {
      'max-lines': ['error', { max: 600 }],
      'sonarjs/no-duplicate-string': 'off',
    },
  },
  {
    // This override replaces the one above, so `this` is allowed only here.
    files: VIEWS,
    rules: {
      'max-classes-per-file': ['error', 1],
      'no-restricted-syntax': ['error', THIN_VIEW],
    },
  },
];
