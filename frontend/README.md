# MyUs Frontend

React + [TanStack Router](https://tanstack.com/router) + [TanStack Query](https://tanstack.com/query) + [Vite](https://vite.dev/)

## 開発

```bash
pnpm install
cp .env.sample .env.local  # 値を設定する
pnpm dev                   # http://127.0.0.1:3000
```

## コマンド

| コマンド | 内容 |
|------|------|
| `pnpm dev` | 開発サーバーを起動する |
| `pnpm lint` | ESLint |
| `pnpm format` | ESLint で直せるものを直す |
| `pnpm typecheck` | 型チェック |
| `pnpm check` | ESLint と型チェック |
| `pnpm check:fix` | `pnpm format` と型チェック |
| `pnpm test` | Vitest のテスト |
| `pnpm build` | `pnpm check` の後に本番用にビルドする。出力は `dist/` |
| `pnpm start` | ビルド結果をプレビューする |

## 環境変数

`VITE_` で始まる変数だけがブラウザに公開される。`VITE_` の変数を読むのは `src/lib/config.ts` だけにする。

`vite build` は本番モードで動き、`.env.production` が `.env.local` より優先される。手元で `.env.local` の値を使ってビルドするときは `vite build --mode development` を使う。

## ルーティング

URL とページの対応は `src/lib/routes.tsx` にまとめている。決まりは `docs/frontend.md` の「データ取得」に従う。
