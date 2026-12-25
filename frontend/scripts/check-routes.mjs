import { readFileSync } from 'node:fs'

const routes = readFileSync('src/lib/routes.tsx', 'utf8')
const source = readFileSync('../infra/aws/prod/products/myus/frontend/ogp.js', 'utf8').replace("import cf from 'cloudfront'", '')
const handler = new Function('cf', `${source}\nreturn handler`)({ updateRequestOrigin: () => {} })
const rewrite = (uri) => handler({ request: { uri, headers: {} } }).uri

const paths = [...routes.matchAll(/page\('([^']+)'/g)].map((match) => match[1].replace(/\$\w+/g, 'x'))
const errors = paths
  .flatMap((path) => [path, path === '/' ? '/en' : `/en${path}`])
  .filter((uri) => rewrite(uri) === uri)
  .map((uri) => `ogp.js に無い: ${uri}`)

if (paths.length === 0) errors.push('routes.tsx からルートを読めない')

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}
