# テスト

手元で流す。`frontend` で実行する。

| コマンド | 流すもの |
| --- | --- |
| `pnpm test:all` | 単体テストと UI テストの全部 |
| `pnpm test:changed` | `origin/main` から変えた FE・BE に関係するテスト。差分が無ければ直前のコミット |
| `pnpm test:unit` | 単体テスト。FE は Vitest、BE は pytest |
| `pnpm test:e2e` | UI テスト |

## 要るもの

- MySQL・Google Chrome・ffmpeg・uv
- `myus/envs`・`myus/fixtures`

## UI テスト

ユーザーガイドの手順を、1ページ1ファイルで `frontend/e2e/guide` に書く。ガイドに無い画面は `frontend/e2e` に直接書く。

- ユーザーを変えるテストは、`createUser` で専用のユーザーを作る
- DB は `myus_e2e` を毎回作り直す。ファイルは `myus/e2e_files` に置く。手元の `myus` と `myus/media` は変えない
- ポートは 3100 と 8100 を使う。Stripe と AWS にはつながない
- 画面の言葉は、手順の「」か `ui` から取る。テストに直接書かない。メールの件名と本文は直接書く
- 手順のキーは、ガイドと同じにする。確かめない手順は `skip` に理由を書く
- [test-cases.md](test-cases.md) の期待値を全部確かめたテストには、`tag` に `@ACC-20` のように ID を付け、結果の欄に「UI テスト」の○を書く。一部だけのときは付けない
- ページを足したら、`frontend/e2e/areas.json` に関係するパスを書く
- 失敗した画面は `pnpm exec playwright show-report e2e-report` で見る

## 失敗したとき

- 画面の不具合なら、コードを直す
- ガイドの誤りなら、文を直す前に「今 → 案」を見せる
