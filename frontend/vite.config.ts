import { fileURLToPath } from 'node:url'
import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { Plugin, UserConfig } from 'vite'
import { defineConfig } from 'vitest/config'
import ja from './src/lib/i18n/locales/ja/common.json'

const src = (dir: string): string => fileURLToPath(new URL(`./src/${dir}`, import.meta.url))

const appVersion = Date.now().toString(36)

const versionFile = (): Plugin => ({
  name: 'version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: appVersion }) })
  },
})

const staticPageTitles: Record<string, string> = {
  '/': 'Home',
  '/media/video': 'Video',
  '/media/audio': 'Audio',
  '/media/blog': 'Blog',
  '/media/comic': 'Comic',
  '/media/picture': 'Picture',
  '/media/chat': 'Chat',
  '/quip': 'Quip',
  '/menu/ranking': 'Ranking',
  '/menu/overview': ja.menu.overview.title,
  '/menu/guide': ja.menu.guide.title,
  ...Object.fromEntries(Object.entries(ja.menu.guide.pages).map(([key, { title }]) => [`/menu/guide/${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, `${title} - ${ja.menu.guide.title}`])),
  '/menu/userpolicy': ja.menu.userpolicy.title,
  '/menu/privacy': ja.menu.privacy.title,
  '/menu/commerce': ja.menu.commerce.title,
}

const staticPages = (): Plugin => ({
  name: 'static-pages',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const index = bundle['index.html']
    const ogTitle = '<meta property="og:title" content="MyUs" />'
    if (index?.type !== 'asset' || !String(index.source).includes(ogTitle)) this.error('index.html に og:title がない')
    Object.entries(staticPageTitles).forEach(([path, name]) => {
      const title = `${name} | MyUs`
      const url = `https://myus.media${path}`
      const head = [`<title>${title}</title>`, `<link rel="canonical" href="${url}" />`, `<meta property="og:url" content="${url}" />`, `<meta property="og:title" content="${title}" />`].join('\n    ')
      const fileName = `pages${path === '/' ? '/top' : path}.html`
      this.emitFile({ type: 'asset', fileName, source: String(index.source).replace(ogTitle, head) })
    })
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
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), versionFile(), staticPages()],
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
  cacheDir: process.env.VITE_CACHE_DIR,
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
