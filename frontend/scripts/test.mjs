import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const FRONTEND = fileURLToPath(new URL('..', import.meta.url))
const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const LOCAL_UV = `${homedir()}/.local/bin/uv`
const UV = existsSync(LOCAL_UV) ? LOCAL_UV : 'uv'
const PRODUCT = /^(frontend\/src\/|myus\/(config|myus|templates)\/)/

const git = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)

const changedFiles = () => {
  const [base] = git(['merge-base', 'origin/main', 'HEAD'])
  const files = [...git(['diff', '--name-only', base]), ...git(['ls-files', '--others', '--exclude-standard'])]
  return files.length > 0 ? [...new Set(files)] : git(['diff', '--name-only', 'HEAD~1', 'HEAD'])
}

const run = (name, command, args, cwd) => {
  console.log(`\n=== ${name} ===`)
  return { name, ok: spawnSync(command, args, { cwd, stdio: 'inherit' }).status === 0 }
}

const frontUnit = () => run('単体テスト FE', 'pnpm', ['exec', 'vitest', 'run'], FRONTEND)
const backUnit = () => run('単体テスト BE', UV, ['run', 'pytest', '-q'], `${ROOT}/myus`)
const uncoveredFiles = []
const uiTest = (specs) => run('UI テスト', 'pnpm', ['exec', 'playwright', 'test', ...specs], FRONTEND)

const changed = () => {
  const { shared, specs } = JSON.parse(readFileSync(`${FRONTEND}/e2e/areas.json`, 'utf8'))
  const files = changedFiles()
  const matches = (file, paths) => paths.some((path) => file.startsWith(path))
  const isShared = files.some((file) => matches(file, shared))
  const targets = Object.keys(specs).filter((spec) => isShared || files.some((file) => matches(file, specs[spec])))
  const uncovered = files.filter((file) => PRODUCT.test(file) && !matches(file, shared) && !Object.values(specs).some((paths) => matches(file, paths)))

  console.log(`変えたファイル ${files.length}件`)
  console.log(`UI テスト：${targets.length > 0 ? targets.join('・') : 'なし'}${isShared ? '（共通の部分を変えたので全部）' : ''}`)
  uncoveredFiles.push(...uncovered)

  return [
    ...(files.some((file) => file.startsWith('frontend/')) ? [frontUnit()] : []),
    ...(files.some((file) => file.startsWith('myus/')) ? [backUnit()] : []),
    ...(targets.length > 0 ? [uiTest(targets.map((spec) => `${spec}.e2e`))] : []),
  ]
}

const modes = {
  unit: () => [frontUnit(), backUnit()],
  changed,
  all: () => [frontUnit(), backUnit(), uiTest([])],
}

const results = modes[process.argv[2]]()

console.log('\n=== 結果 ===')
results.forEach(({ name, ok }) => console.log(`${ok ? '○' : '✕'} ${name}`))
if (uncoveredFiles.length > 0) console.log(`\nUI テストが無い変更：\n${uncoveredFiles.map((file) => `  ${file}`).join('\n')}`)
process.exit(results.every(({ ok }) => ok) ? 0 : 1)
