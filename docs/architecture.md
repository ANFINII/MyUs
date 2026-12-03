# MyUs アーキテクチャ

[README](../readme.md) / [目次](index.html) / 関連：[技術の解説](technology.md)・[インフラ](infrastructure.md)・[AWS 構成図](aws-architecture.html)・[バックエンド](backend.md)・[フロントエンド](frontend.md)・[設計書](myus.md)

本番の AWS の構成は [infrastructure.md](infrastructure.md) と、図にした [aws-architecture.html](aws-architecture.html) にある。

ここで使っている Event Sourcing・CQRS・ヘキサゴナルアーキテクチャなどの考え方と技術の説明は [technology.md](technology.md) にある。

## 技術スタック

| 領域 | 技術 |
|---|---|
| バックエンド | Python 3.15 / Django 6 / django-ninja / Django Channels / uvicorn（本番）・Daphne（開発） |
| フロントエンド | React 19 / TypeScript / Vite / TanStack Router / TanStack Query / React Compiler |
| データベース・キャッシュ | MySQL 9.7 / Redis 8 |
| 決済 | Stripe |
| AI | Gemini / OpenAI / Claude |
| メディア | ffmpeg（HLS 変換） / video.js 10 / Tiptap |
| 開発環境 | Docker Compose / uv / pnpm |
| 静的解析・テスト | mypy / ruff / pytest / ESLint / Vitest |
| エラーの監視 | Sentry（BE・FE。本番だけ） |
| CI・配信 | GitHub Actions / S3 + CloudFront |
| 本番のインフラ | AWS（EC2・RDS・S3・CloudFront・SSM）/ Terraform（[infrastructure.md](infrastructure.md)） |

## 全体構成

```mermaid
flowchart LR
    Browser[ブラウザ<br/>React SPA]
    subgraph Backend[バックエンド（uvicorn / ASGI）]
        Inbound[adapter/inbound<br/>HTTP・WebSocket]
        Usecase[usecase]
        Domain[domain<br/>data・interface・集約]
        Outbound[adapter/outbound<br/>db・payment・ai]
    end
    MySQL[(MySQL)]
    Redis[(Redis<br/>Channel Layer)]
    Stripe[Stripe]
    AI[Gemini・OpenAI・Claude]

    Browser -->|REST / Cookie の JWT| Inbound
    Browser <-->|WebSocket| Inbound
    Inbound --> Usecase --> Domain
    Outbound -.->|interface を実装| Domain
    Outbound --> MySQL
    Inbound --> Redis
    Stripe -->|webhook| Inbound
    Outbound -->|PaymentInterface の実装| Stripe
    Outbound -->|AiInterface の実装| AI
```

- フロントエンドは SPA として S3 と CloudFront から配信し、バックエンドの REST API を呼ぶ
- バックエンドは ASGI で HTTP と WebSocket の両方を受ける。本番は uvicorn、開発の `runserver` は Daphne
- WebSocket のメッセージは Redis の Channel Layer で配る
- メディアは、開発はローカルディスク、本番は S3 に置いて CloudFront から配信する
- チャットの AI は、ユーザーがカスタム設定に入れた自分の API キーで各社の API を呼ぶ

## バックエンド

### ディレクトリ構成（`myus/`）

| ディレクトリ | 役割 |
|---|---|
| `config/` | Django の設定・`urls.py`・`asgi.py`・ミドルウェア |
| `myus/` | アプリのパッケージ（下の「レイヤー構成」） |
| `tests/` | テスト（pytest）。本番で動くコードではないのでパッケージの外に置く |
| `static/` | 管理画面の CSS・画像の初期値 |
| `templates/` | 管理画面の上書き・メールの文面 |

### レイヤー構成（`myus/myus/`）

| ディレクトリ | 役割 |
|---|---|
| `adapter/inbound/<ドメイン>/` | django-ninja のエンドポイントと WebSocket の consumer。入力の検証と、`Result` から HTTP レスポンスへの変換。router は `router.py`、API の入出力スキーマは `schema.py`、出力への変換は `convert.py`。WebSocket の consumer は `websocket/consumer.py`。本人だけの API も公開の API と同じ class に置く。自分のものを読む API は `list_me`・`get_me` にし、URL は `/media/video/me` のようにする。公開のものが無いときは `/me` を付けない。広告の1件は `get`・`/advertise/{ulid}`、チャンネルの一覧は `list`・`/channel` にする。作成・更新・削除は公開と同じ URL に置く |
| `adapter/inbound/common/` | どの router も使うスキーマ。`ErrorOut`・`SuccessOut` など |
| `adapter/inbound/routers.py` | django-ninja のルーターをまとめて登録する（`config/urls.py` が読む） |
| `adapter/outbound/db/` | repository の実装（Django ORM）。共通の部品は `common.py`（`get_save_new_ids`・`page_queryset`・`sort_ids`） |
| `adapter/outbound/payment/` | 決済会社の実装（`PaymentInterface` の Stripe 実装は `stripe/`） |
| `adapter/outbound/ai/` | AI の会社ごとの `AiInterface` の実装。`gemini/`・`openai/`・`claude/` |
| `usecase/<ドメイン>/` | 業務ロジック。adapter から呼ぶ関数は `core.py`、補助の関数は `convert.py`、入出力の DTO は `dto.py`。adapter/inbound も DTO で usecase の結果を受け取る。大きい `media/`・`payment/` は、`usecase/media/main/video/`・`usecase/payment/subscription/` のように、種類やすることごとのディレクトリに分ける。作品のまわりのものは `media/` の下に分ける。作品そのものの6種類は、adapter/inbound も usecase も `media/main/` に置く。管理画面から呼ぶ本人だけの関数も、公開の関数と同じ `core.py`・`convert.py` に置く。種類をまたぐ型は `adapter/inbound/media/main/schema.py`、ホームと閲覧は `media/` の直下に置く。作品に付ける情報のカテゴリー・ハッシュタグ・親作品と派生作品は `media/metadata/`、作品をきっかけにしたやりとりのコメント・メッセージは `media/interaction/`、作品を集めるシリーズ・プレイリスト・後で見るは `media/collection/` に置く。作品の値を変える閲覧数は `media/`、投稿者の集計にだけ書く視聴時間は `analytics/` に置く。いくつかで使う補助の関数は `usecase/media/common.py`・`usecase/payment/common.py` に置く |
| `domain/<ドメイン>/` | repository の interface（`interface.py`）と Data（`data.py`）、ルール（`validation.py`）。I/O を持たない |
| `domain/<ドメイン>/<集約>/` | Event Sourcing の集約（状態・イベント・判断・適用）。I/O を持たない関数。いまは `domain/payment/subscription/` |
| `domain/media/common.py` | メディアの検索の条件（`FilterOption`・`SortOption`・`PageOption`） |
| `injectors/` | interface と実装の対応付け（`module.py`） |
| `utils/` | どの層からも使う部品。`common/`（`Result`・logger）・`constants/`・`enum/`・`functions/`（汎用の関数は `functions/common.py`） |
| `db/` | Django のモデル（`models/`）・マイグレーション（Git の管理外）・管理コマンド（`management/commands/`）・管理画面（`admin.py`） |
| `backends.py` | 管理画面のログインの backend |

### 構成の方針

- パッケージ名は製品名の `myus`。Django の app の `label` の `myus` とテーブル名は変えない
- adapter は入ってくる側の `inbound/` と出ていく側の `outbound/` に分け、`outbound/` は出ていく先の `db/`・`payment/`・`ai/` で分ける
- usecase は Pydantic の schema を受け取らない。adapter が schema を DTO に組み替えて渡す
- domain はドメインごとのディレクトリにし、Data・Interface・ルール・集約を同じ場所に置く
- `index.py` のような中身のわからない名前や、`types` のような標準ライブラリと同じ名前は使わない。複数のドメイン・ファイルで共通に使う部品は `common.py` にする
- 同じ層の中の import は相対パス、層をまたぐものは `myus.` から始まる絶対パスにする。詳しくは [backend.md](backend.md) の「インポート」

usecase は interface にだけ依存し、実装は `injector` から取得する。Django ORM や Stripe の SDK は usecase から直接使わない。テストでは repository を fake に差し替える。

### エラーハンドリング

repository と usecase は例外を投げず、`Result[T, E]` を返す。

- 想定外の例外は `@Result.shield_exception()` で `FatalError` に変換する
- エラー型は `ValidationError`・`ForbiddenError`・`NotFoundError`・`ConflictError`・`HistoryCorruptedError`・`FatalError` の共通型を使う
- HTTP ステータスへの変換は adapter 層だけで行う
- 複数の書き込みは `atomic_result` で1つのトランザクションにまとめ、Err が返ったらロールバックする

詳細は [backend.md](backend.md) を参照。

## フロントエンド

### ディレクトリ構成（`frontend/src/`）

| ディレクトリ | 役割 |
|---|---|
| `api/` | API の呼び出し。結果は `neverthrow` の `Result` で返す |
| `lib/` | axios・TanStack Query・i18n の設定とルーティング（`lib/routes.tsx`） |
| `components/parts/` | ボタン・入力などの小さな部品 |
| `components/widgets/` | 部品を組み合わせた単位（コメント・プレイヤー・モーダルなど） |
| `components/layout/` | ヘッダー・サイドバー・フッター |
| `components/pages/` | ページ |
| `components/hooks/`・`components/provider/` | カスタムフック・Context |
| `types/`・`utils/`・`styles/` | 型定義・共通関数・SCSS |

- ルーティングは TanStack Router、データの取得とキャッシュは TanStack Query で行う
- ページごとに loader でデータを先に取得する

詳細は [frontend.md](frontend.md)・[css.md](css.md) を参照。

## リアルタイム通信・メディア配信

- チャットのメッセージとスレッドは Django Channels の WebSocket で送受信する
- 動画は変換前のまま保存し、`encode_videos` の encoder が ffmpeg で HLS に変換して、video.js で再生する
- オーディオは変換前のまま保存し、動画と同じ encoder が ffmpeg で MP3 に変換して、音の大きさを測る
- ブログなどの本文は Tiptap で編集し、表示時に DOMPurify で無害化する

## 決済

Stripe から届いたイベントの `PaymentEvent` と、サブスクリプションの集約の履歴の `es_event` を正とし、ほかのテーブルはそこから作る投影にする。イベントを流し直せば作り直せる。

```mermaid
flowchart LR
    Stripe[Stripe] -->|webhook| Webhook[署名を検証して記録]
    Webhook --> PE[(PaymentEvent)]
    PE --> Worker[worker<br/>process_payment_events]
    Worker -->|サブスクリプション| Agg[Subscription 集約] --> ES[(es_event)]
    Agg --> Sub[(Subscription<br/>UserPlan)]
    Worker -->|支払・返金・入金・購入| Pay[(PaymentTransaction<br/>PaymentLedgerEntry<br/>PaymentPayout<br/>Product<br/>Purchase)]
```

詳細は [myus.md](myus.md) の「決済システム」と [roadmap.md](roadmap.md) を参照。

## 静的解析・CI

| 対象 | 内容 |
|---|---|
| バックエンド | mypy（strict）・ruff・`manage.py check`・pytest（`.github/workflows/backend.yml`） |
| フロントエンド | ESLint・tsc・Vitest・ビルド・main では S3 へのデプロイ（`.github/workflows/frontend.yml`） |
| ワークフロー | actionlint・zizmor でワークフロー自体を検査する。`.github/workflows/github-actions.yml` |

本番へのデプロイの `deploy.yml` と Terraform の `infra.yml` は [infrastructure.md](infrastructure.md) にある。

## ローカル開発

### バックエンド

`myus/envs/` に `django.env`・`mysql.env`・`redis.env` を用意する。中身はリポジトリのルートの `envs/sample.env` を参考にする。マイグレーションは Git の管理外なので、最初に作ってから流す。

```bash
docker compose up -d --build
docker compose exec myus_backend sh -c "python manage.py makemigrations myus --settings config.settings.local && python manage.py migrate --settings config.settings.local"
# http://127.0.0.1:8000
```

- `docker compose up -d` の1つで、BE・決済の worker・動画とオーディオの encoder・有料チャットの期限の通知の notifier・MySQL・Redis が立ち上がる。止めるときは `docker compose down`
- イメージ `myus-local` は BE だけがビルドし、worker・encoder・notifier も同じイメージを使う
- コンテナの中の MySQL・Redis の接続先は、`docker-compose.yml` の `environment` で `mysql`・`myus_redis` に上書きする。`django.env` は Mac で直接動かすときの `127.0.0.1` のまま
- Mac から docker の MySQL には `127.0.0.1:3356`、Redis には `127.0.0.1:6356` でつなぐ

### フロントエンド

```bash
cd frontend
pnpm install
cp .env.sample .env.local
pnpm dev  # http://127.0.0.1:3000
```
