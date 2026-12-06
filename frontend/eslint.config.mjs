import { fixupConfigRules, fixupPluginRules } from '@eslint/compat'
import js from '@eslint/js'
import tsEsLintPlugin from '@typescript-eslint/eslint-plugin'
import importPlugin from 'eslint-plugin-import'
import pluginReact from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import unusedPlugin from 'eslint-plugin-unused-imports'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const restrictedPaths = [
  { name: '@tanstack/react-query', importNames: ['keepPreviousData'], message: 'keepPreviousData は使わない' },
]

const partsAllowed = ['Icon', 'Spinner', 'ExImage']

const partsImports = (allowed) => ['error', {
  paths: restrictedPaths,
  patterns: [{
    group: ['components/parts/**', ...[...partsAllowed, ...allowed].flatMap((name) => [`!components/parts/${name}`, `!components/parts/${name}/**`])],
    message: 'parts/ は他の parts/ を import しない。使ってよいのは Icon・Spinner・ExImage と、docs/frontend.md の例外だけ',
  }],
}]

/** @type {import('eslint').Linter.Config[]} */
export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...fixupConfigRules(pluginReact.configs.flat.recommended),
  {
    files: ['*.{js,mjs,cjs}'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    settings: {
      react: {
        version: 'detect',
      },
      'import/resolver': {
        node: {
          extensions: ['.ts', '.tsx', '.js'],
          moduleDirectory: ['node_modules', 'src'],
        },
      },
    },
    plugins: {
      react: fixupPluginRules(pluginReact),
      'react-hooks': reactHooks,
      'import': fixupPluginRules(importPlugin),
      'unused-imports': unusedPlugin,
      '@typescript-eslint': tsEsLintPlugin,
    },
    rules: {
      semi: ['error', 'never'],
      quotes: ['error', 'single'],
      eqeqeq: ['error', 'always'],
      camelcase: ['error', { properties: 'always' }],
      'no-console': ['error'],
      'no-multi-spaces': ['error'],
      'no-multiple-empty-lines': ['error', { max: 1, maxBOF: 0, maxEOF: 0 }],
      'no-magic-numbers': ['off', { ignore: [0, 1, 2] }],
      'prefer-const': ['error'],
      'comma-dangle': ['error', 'always-multiline'],
      'comma-spacing': ['error', { before: false, after: true }],
      'space-infix-ops': ['error', { 'int32Hint': false }],
      'space-in-parens': ['error', 'never'],
      'space-before-blocks': 'error',
      'space-before-function-paren': ['error', { 'anonymous': 'never', 'named': 'never', 'asyncArrow': 'always' }],
      'spaced-comment': ['error', 'always', { markers: ['/'] }],
      'array-bracket-spacing': ['error', 'never'],
      'key-spacing': ['error', { beforeColon: false, afterColon: true }],
      'keyword-spacing': 'error',
      'arrow-spacing': ['error', { before: true, after: true }],
      'func-call-spacing': ['error', 'never'],
      'object-curly-spacing': ['error', 'always'],
      'object-curly-newline': ['error', { 'consistent': true }],
      'eol-last': ['error', 'always'],
      'react/jsx-uses-react': 'off',
      'react/no-multi-comp': ['error', { ignoreStateless: false }],
      'react/react-in-jsx-scope': 'off',
      ...reactHooks.configs.flat.recommended.rules,
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      'unused-imports/no-unused-imports': 'error',
      'no-restricted-imports': ['error', {
        paths: [
          { name: '@tanstack/react-router', message: 'components/hooks/useRouter の useRouter を通す' },
          { name: '@tanstack/react-query', importNames: ['keepPreviousData'], message: 'keepPreviousData は使わない' },
        ],
      }],
      'no-restricted-properties': ['error',
        { property: 'prefetchQuery', message: 'queryClient.query を使う' },
        { property: 'fetchQuery', message: 'queryClient.query を使う' },
        { property: 'ensureQueryData', message: 'queryClient.query を使う' },
      ],
      'no-restricted-syntax': ['error',
        { selector: "FunctionDeclaration[id.name=/^[A-Z]/] > BlockStatement > ReturnStatement > Literal[raw='null']", message: 'コンポーネントは null を返さず、<></> を返す' },
        { selector: "FunctionDeclaration[id.name=/^[A-Z]/] > BlockStatement > IfStatement > ReturnStatement > Literal[raw='null']", message: 'コンポーネントは null を返さず、<></> を返す' },
        { selector: "CallExpression[callee.property.name='then']", message: 'async/await を使い、.then は使わない' },
        { selector: "CallExpression[callee.name='useState']:not([typeArguments])", message: 'useState には型引数を指定する' },
        { selector: "NewExpression[callee.name='Date'][arguments.length<2]", message: 'toDate・datetimeHour を使う。new Date は年月日を別々に渡すときだけ' },
        { selector: "MemberExpression[object.name='window'][property.name='history']", message: 'useRouter を通す' },
        { selector: "MemberExpression[object.object.name='window'][object.property.name='location'][property.name!='origin']", message: 'useRouter を通す。使ってよいのは window.location.origin だけ' },
      ],
      'import/no-restricted-paths': ['error', {
        zones: [
          { target: './src/components/parts', from: './src/components/widgets', message: 'parts/ から widgets/ を import しない' },
          { target: './src/components/parts', from: './src/components/pages', message: 'parts/ から pages/ を import しない' },
          { target: './src/components/widgets', from: './src/components/pages', message: 'widgets/ から pages/ を import しない' },
        ],
      }],
      'import/order': ['error',
        {
          groups: ['builtin', 'external', 'internal', ['sibling', 'index'], 'parent'],
          alphabetize: { order: 'asc', caseInsensitive: false },
          'newlines-between': 'never',
          pathGroupsExcludedImportTypes: ['builtin'],
          pathGroups: [
            { pattern: '{react,react/**,react-dom/**,react-**}', group: 'builtin', position: 'before' },
            { pattern: 'lib/**', group: 'internal', position: 'before' },
            { pattern: 'types/**', group: 'internal', position: 'before' },
            { pattern: '{api/**,api/external/**,api/internal/**}', group: 'internal', position: 'before' },
            { pattern: 'utils/**', group: 'internal', position: 'before' },
            { pattern: 'components/hooks/**', group: 'internal', position: 'before' },
            { pattern: 'components/provider/**', group: 'internal', position: 'before' },
            { pattern: '{components/layout,components/layout/**}', group: 'internal', position: 'before' },
            { pattern: 'components/parts/**', group: 'sibling', position: 'before' },
            { pattern: 'components/widgets/**', group: 'sibling', position: 'before' },
            { pattern: 'components/pages/**', group: 'sibling', position: 'before' },
            { pattern: './*.module.scss', group: 'sibling', position: 'after' },
            { pattern: '../*.module.scss', group: 'parent', position: 'after' },
            { pattern: '../../**/!(*.module.scss)', patternOptions: { dot: true }, group: 'parent', position: 'after' },
            { pattern: '../../*.module.scss', patternOptions: { dot: true }, group: 'parent', position: 'after' },
            { pattern: '../../../**/!(*.module.scss)', patternOptions: { dot: true }, group: 'parent', position: 'after' },
            { pattern: '../../../*.module.scss', patternOptions: { dot: true }, group: 'parent', position: 'after' },
            { pattern: '../../../../**/!(*.module.scss)', patternOptions: { dot: true }, group: 'parent', position: 'after' },
            { pattern: '../../../../*.module.scss', patternOptions: { dot: true }, group: 'parent', position: 'after' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/main.tsx', 'src/lib/**', 'src/components/hooks/useRouter.tsx', 'src/components/hooks/usePageLoading.tsx', 'src/components/layout/PageLayout/index.tsx', 'src/components/widgets/Status/Loading.tsx', 'src/components/widgets/Status/RouteError.tsx'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{ name: '@tanstack/react-query', importNames: ['keepPreviousData'], message: 'keepPreviousData は使わない' }],
      }],
    },
  },
  {
    files: ['src/lib/**', 'src/components/hooks/useRouter.tsx'],
    rules: {
      'no-restricted-syntax': ['error',
        { selector: "CallExpression[callee.name='useState']:not([typeArguments])", message: 'useState には型引数を指定する' },
      ],
    },
  },
  {
    files: ['src/utils/functions/datetime.ts', 'src/components/hooks/useDatetime.tsx', 'src/components/parts/Input/DateSelect/func.ts'],
    rules: {
      'no-restricted-syntax': ['error',
        { selector: "CallExpression[callee.property.name='then']", message: 'async/await を使い、.then は使わない' },
        { selector: "CallExpression[callee.name='useState']:not([typeArguments])", message: 'useState には型引数を指定する' },
      ],
    },
  },
  {
    files: ['src/components/parts/**'],
    rules: { 'no-restricted-imports': partsImports([]) },
  },
  {
    files: ['src/components/parts/Avatar/Link/**'],
    rules: { 'no-restricted-imports': partsImports(['Avatar', 'Link']) },
  },
  {
    files: ['src/components/parts/Input/SelectBox/**'],
    rules: { 'no-restricted-imports': partsImports(['Select']) },
  },
  {
    files: ['src/components/parts/Modal/**', 'src/components/parts/Toast/**'],
    rules: { 'no-restricted-imports': partsImports(['Button']) },
  },
  {
    files: ['src/lib/query/**', 'src/api/uri.ts'],
    rules: { '@typescript-eslint/explicit-module-boundary-types': 'off' },
  },
]
