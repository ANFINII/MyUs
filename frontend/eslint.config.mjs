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

const partsAllow = (name) => {
  const parents = name.split('/').slice(0, -1).map((_, i, dirs) => `!components/parts/${dirs.slice(0, i + 1).join('/')}`)
  return [...parents, `!components/parts/${name}`, `!components/parts/${name}/**`]
}

const partsImports = (allowed) => ['error', {
  paths: restrictedPaths,
  patterns: [{
    group: ['components/parts/**', ...[...partsAllowed, ...allowed].flatMap(partsAllow)],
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
      semi: ['error', 'never'], // セミコロンを不要に
      quotes: ['error', 'single'], // シングルクォートを強制
      eqeqeq: ['error', 'always'], // 厳密な等価演算子を強制
      camelcase: ['error', { properties: 'always' }], // キャメルケースを強制
      'no-console': ['error'], // console の使用を禁止
      'no-multi-spaces': ['error'], // 複数スペースを禁止
      'no-multiple-empty-lines': ['error', { max: 1, maxBOF: 0, maxEOF: 0 }], // 連続する空行を禁止
      'no-magic-numbers': ['off', { ignore: [0, 1, 2] }], // マジックナンバーの使用を警告
      'prefer-const': ['error'], // 再代入されない変数に const を強制
      'comma-dangle': ['error', 'always-multiline'], // 配列やオブジェクトの最後にカンマを強制
      'comma-spacing': ['error', { before: false, after: true }], // カンマの後にスペースを強制
      'space-infix-ops': ['error', { 'int32Hint': false }], // 演算子の前後にスペースを強制
      'space-in-parens': ['error', 'never'], // 丸括弧内にスペースを禁止
      'space-before-blocks': 'error', // ブロック開始の前にスペースを強制
      'space-before-function-paren': ['error', { 'anonymous': 'never', 'named': 'never', 'asyncArrow': 'always' }], // スペースの設定
      'spaced-comment': ['error', 'always', { markers: ['/'] }], // コメントの開始にスペースを強制
      'array-bracket-spacing': ['error', 'never'], // 配列の括弧内にスペースを禁止
      'key-spacing': ['error', { beforeColon: false, afterColon: true }], // キーとコロンの間隔を設定
      'keyword-spacing': 'error', // if文の括弧前にスペースを強制
      'arrow-spacing': ['error', { before: true, after: true }], // アロー関数の矢印前後にスペースを強制
      'func-call-spacing': ['error', 'never'], // 関数呼び出し時の関数名と括弧の間にスペースを禁止
      'object-curly-spacing': ['error', 'always'], // オブジェクトの中括弧内にスペースを強制
      'object-curly-newline': ['error', { 'consistent': true }], // オブジェクトの括弧内での改行を一貫性を持たせる
      'eol-last': ['error', 'always'], // ファイル末尾に空行を強制
      'padding-line-between-statements': ['error', { blankLine: 'always', prev: '*', next: 'multiline-const' }, { blankLine: 'always', prev: 'multiline-const', next: '*' }], // 複数行の const の前後に空行を強制
      'react/jsx-uses-react': 'off', // Reactのimportが不要
      'react/no-multi-comp': ['error', { ignoreStateless: false }],
      'react/react-in-jsx-scope': 'off', // Reactのimportが不要
      ...reactHooks.configs.flat.recommended.rules,
      'react-hooks/exhaustive-deps': 'error', // Hooksの依存配列の漏れを禁止
      '@typescript-eslint/no-explicit-any': 'error', // anyの使用を禁止
      '@typescript-eslint/explicit-module-boundary-types': 'error', // export する関数の引数と戻り値の型を必須に // 関数の戻り値の型を必須に
      'unused-imports/no-unused-imports': 'error', // 未使用のimportを禁止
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
      }], // ディレクトリ間の依存方向を強制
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
    files: ['src/components/parts/Button/Link/**'],
    rules: { 'no-restricted-imports': partsImports(['Link']) },
  },
  {
    files: ['src/components/parts/Input/DateSelect/**'],
    rules: { 'no-restricted-imports': partsImports(['Button', 'Input/Select']) },
  },
  {
    files: ['src/components/parts/Input/Membership/**'],
    rules: { 'no-restricted-imports': partsImports(['Button']) },
  },
  {
    files: ['src/components/parts/DataTable/**'],
    rules: { 'no-restricted-imports': partsImports(['Input/CheckBox']) },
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
