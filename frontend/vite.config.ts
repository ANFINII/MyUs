import { fileURLToPath } from 'node:url'
import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { Plugin, UserConfig } from 'vite'
import { defineConfig } from 'vitest/config'

const src = (dir: string): string => fileURLToPath(new URL(`./src/${dir}`, import.meta.url))

const appVersion = Date.now().toString(36)

const versionFile = (): Plugin => ({
  name: 'version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: appVersion }) })
  },
})

type PostcssOptions = Exclude<NonNullable<NonNullable<UserConfig['css']>['postcss']>, string>
type PostcssPlugin = Extract<NonNullable<PostcssOptions['plugins']>[number], { postcssPlugin: string }>

const hoverMedia: PostcssPlugin = {
  postcssPlugin: 'hover-media',
  Once(root, { AtRule }) {
    root.walkRules((rule) => {
      if (rule.parent?.type === 'atrule' && (rule.parent as { params?: string }).params === '(hover: hover)') return
      const hover = rule.selectors.filter((s) => s.includes(':hover'))
      if (hover.length === 0) return
      const rest = rule.selectors.filter((s) => !s.includes(':hover'))
      const media = new AtRule({ name: 'media', params: '(hover: hover)' })
      media.append(rule.clone({ selectors: hover }))
      rule.after(media)
      if (rest.length === 0) rule.remove()
      else rule.selectors = rest
    })
  },
}

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), versionFile()],
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion),
  },
  css: {
    postcss: { plugins: [hoverMedia] },
  },
  resolve: {
    alias: {
      api: src('api'),
      components: src('components'),
      lib: src('lib'),
      styles: src('styles'),
      types: src('types'),
      utils: src('utils'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
  },
})
