# Claude Code 開発ルール

## 用語

画面の文言・docs・コメント・PR・返事は [docs/ubiquitous.md](docs/ubiquitous.md) の言葉で書く。書き方は [docs/writing.md](docs/writing.md) に従う。

## 指示の残し方

ユーザーが今後も守る指示を出したら、頼まれなくても CLAUDE.md か docs の該当する決まりに書き、PR に入れる。memory だけに残さない。

## アーティファクトの案

- 没になった案と、決まって実装した内容は消し、今決めてもらう案だけを残す

## コミットと PR

- コミットしたら、頼まれなくても push して PR を作る
- 自分のセッションの開いている PR があれば、そこに足して題名と説明を直す。別のセッションの PR には混ぜない
- PR を分けるのは、ユーザーが指示したときだけ

## コーディングルール

### 共通
- 素の名前は主な使い方に付け、ほかの動きは名前に足す。似た関数を足すときは、前の名前も見直す。例は再生の `getHires` とダウンロードの `getHiresDownloadUrl`

### バックエンド（myus/）
- 対象: Python・Django のコード
- ルールファイル: [docs/backend.md](docs/backend.md)
- DB の命名: [docs/database.md](docs/database.md)
- 並び順: [docs/order.md](docs/order.md)
- リンターチェック: `uv run mypy myus config tests` と `uv run ruff check myus config tests --extend-ignore I`
- モデルの命名チェック: `uv run python manage.py check --tag myus_db`
- router・schema を変えたら: myus で `uv run python manage.py export_openapi` を流し、`docs/openapi.json` を書き出し直す

### フロントエンド（frontend/）
- 対象: TypeScript・React のコード。Vite と TanStack Router を使う
- ルールファイル: [docs/frontend.md](docs/frontend.md)
- CSS と SCSS: [docs/css.md](docs/css.md)
- 並び順: [docs/order.md](docs/order.md)
- リンターチェック: `pnpm check`

## 確認フロー

1. コードを書く
2. 対象のルールファイルを Read ツールで読み込む
3. ルールに合っているか確かめ、違反があれば直す
4. リンターチェックを実行し、エラーがあれば直す
5. `frontend` で `pnpm test:changed` を流し、失敗があれば直す。[docs/test.md](docs/test.md)
