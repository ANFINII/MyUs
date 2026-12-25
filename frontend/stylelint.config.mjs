const VALUE = String.raw`(?:[^\s()*]+|[a-z-]+\((?:[^()]|\([^()]*\))*\))`
const THREE_VALUES = new RegExp(`^${VALUE}\\s+${VALUE}\\s+${VALUE}$`)

/** @type {import('stylelint').Config} */
export default {
  plugins: ['stylelint-order'],
  customSyntax: 'postcss-scss',
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'declaration-no-important': true,
    'length-zero-no-unit': [true, { ignore: ['custom-properties'] }],
    'selector-class-pattern': ['^([a-z][a-z0-9]*(_[a-z0-9]+)*|is-editor-empty)$', { message: 'クラス名は snake_case にする' }],
    'function-url-scheme-disallowed-list': [['data'], { message: 'url("data:...") は使わない。SVG はコンポーネントに置く' }],
    'declaration-property-value-disallowed-list': { cursor: ['not-allowed'], 'text-decoration': ['underline'], padding: [THREE_VALUES], margin: [THREE_VALUES], inset: [THREE_VALUES] },
    'max-nesting-depth': [5, { ignore: ['pseudo-classes', 'blockless-at-rules'], ignoreAtRules: ['media'] }],
    'declaration-empty-line-before': 'never',
    'rule-empty-line-before': ['always-multi-line', { except: ['first-nested'] }],
    'order/properties-order': [
      [
        'position', 'top', 'right', 'bottom', 'left', 'display', 'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-self', 'gap', 'flex', 'flex-shrink', 'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row',
        'width', 'min-width', 'max-width', 'height', 'min-height', 'max-height', 'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'box-sizing', 'object-fit',
        'font-family', 'font-size', 'font-weight', 'line-height', 'text-align', 'text-decoration', 'text-overflow', 'text-indent', 'white-space', 'word-break', 'overflow-wrap', 'list-style', 'color',
        'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'outline', 'box-shadow', 'background',
        'overflow', 'overflow-x', 'overflow-y', 'opacity', 'transform', 'transition', 'animation', 'z-index', 'pointer-events', 'user-select', 'cursor',
      ],
      { unspecified: 'ignore' },
    ],
  },
  overrides: [
    { files: ['src/styles/mixin/tiptap.scss'], rules: { 'declaration-property-value-disallowed-list': { cursor: ['not-allowed'], padding: [THREE_VALUES], margin: [THREE_VALUES], inset: [THREE_VALUES] } } },
    { files: ['src/styles/reset.scss', 'src/components/widgets/Video/SettingsMenu.module.scss'], rules: { 'declaration-no-important': null } },
  ],
}
