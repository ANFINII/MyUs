# MyUs アーキテクチャ

[目次](index.html)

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
| `adapter/inbound/<ドメイン>/` | django-ninja のエンドポイントと WebSocket の consumer。入力の検証と、`Result` から HTTP レスポンスへの変換。router は `router.py`、API の入出力スキーマは `schema.py`、出力への変換は `convert.py`。WebSocket の consumer は `websocket/consumer.py` |
| `adapter/inbound/common/` | どの router も使うスキーマ。`ErrorOut`・`SuccessOut` など |
| `adapter/inbound/routers.py` | django-ninja のルーターをまとめて登録する（`config/urls.py` が読む） |
| `adapter/outbound/db/` | repository の実装（Django ORM）。共通の部品は `common.py`（`get_save_new_ids`・`page_queryset`・`sort_ids`） |
| `adapter/outbound/payment/` | 決済会社の実装（`PaymentInterface` の Stripe 実装は `stripe/`） |
| `adapter/outbound/ai/` | AI の会社ごとの `AiInterface` の実装。`gemini/`・`openai/`・`claude/` |
| `usecase/<ドメイン>/` | 業務ロジック。adapter から呼ぶ関数は `core.py`、補助の関数は `convert.py`、入出力の DTO は `dto.py` |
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
- domain はドメインごとのディレクトリにし、Data・Interface・ルール・集約を同じ場所に置く
- 層の責務と依存の向きは [backend.md](backend.md) の「アーキテクチャ」にある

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

- 仕組みは [myus.md](myus.md) の「決済システム」、残りは [roadmap.md](roadmap.md) の「Event Sourcing + CQRS」にある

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

---

## 技術の解説

MyUs で使っている設計の考え方と技術の名前を、「どんな技術か」「なぜ使うか」「MyUs のどこで使っているか」の3つでまとめる。

### 一覧

| 分類 | 技術・考え方 | MyUs で使っている所 |
|---|---|---|
| 全体の形 | [ヘキサゴナルアーキテクチャ](#ヘキサゴナルアーキテクチャ) | `adapter/inbound`・`adapter/outbound` |
| 全体の形 | [レイヤードアーキテクチャ](#レイヤードアーキテクチャ) | adapter → usecase → domain |
| 全体の形 | [ドメイン駆動設計（DDD）](#ドメイン駆動設計ddd) | `domain/<ドメイン>/`・[ubiquitous.md](ubiquitous.md) |
| 部品の作り方 | [Repository パターン](#repository-パターン) | `domain/<ドメイン>/interface.py`・`adapter/outbound/db/` |
| 部品の作り方 | [依存性の注入（DI）](#依存性の注入di) | `injectors/module.py` |
| 部品の作り方 | [DTO とデータの組み替え](#dto-とデータの組み替え) | `usecase/<ドメイン>/dto.py`・`schema.py` |
| エラー | [Result 型](#result-型) | BE の `utils/common/result/`・FE の `neverthrow` |
| 型 | [判別共用体と網羅のチェック](#判別共用体と網羅のチェック) | 集約の `state.py`・`match` と `assert_never` |
| 決済 | [Event Sourcing](#event-sourcing) | `es_event`・集約 |
| 決済 | [集約](#集約) | `domain/payment/subscription/` など4つ |
| 決済 | [decide と apply](#decide-と-apply) | 集約の `decide.py`・`apply.py` |
| 決済 | [CQRS](#cqrs) | 書き込みの集約と、読むための投影 |
| 決済 | [Projector と投影](#projector-と投影) | `project_<集約>_data`・`es_projection_progress`・`reproject` |
| 決済 | [Inbox](#inbox) | `PaymentEvent`・`process_payment_events` |
| 決済 | [Outbox](#outbox) | `es_outbox` |
| 決済 | [冪等性と冪等キー](#冪等性と冪等キー) | 解約の要求・`(provider, event_id)` の一意制約 |
| 決済 | [楽観ロック](#楽観ロック) | `(aggregate_type, aggregate_id, seq)` の一意制約 |
| 決済 | [イベントの版とスキーマの検査](#イベントの版とスキーマの検査) | `.V1`・`test_schema_compatibility.py` |
| 決済 | [帳簿と事実索引](#帳簿と事実索引) | Ledger 集約・`es_ledger_entry_index` |
| 通信 | [ASGI と WebSocket](#asgi-と-websocket) | uvicorn・Django Channels・Redis の Channel Layer |
| 通信 | [Webhook](#webhook) | `/payment/webhook` |
| 通信 | [worker による非同期の処理](#worker-による非同期の処理) | `myus_worker`・`myus_encoder`・`myus_notifier` |
| 認証 | [JWT と Cookie](#jwt-と-cookie) | access と refresh のトークン |
| メディア | [HLS](#hls) | ffmpeg・video.js |
| FE | [SPA](#spa) | React・Vite・S3 と CloudFront |
| FE | [サーバーの状態のキャッシュ](#サーバーの状態のキャッシュ) | TanStack Query |
| FE | [型のついたルーティングと loader](#型のついたルーティングと-loader) | TanStack Router |
| FE | [CSS Modules](#css-modules) | `.module.scss` |
| ID | [ULID](#ulid) | URL に出す `ulid` |
| インフラ | [IaC](#iac) | Terraform の `infra/aws/` |
| インフラ | [CDN](#cdn) | CloudFront |

---

### 全体の形

#### ヘキサゴナルアーキテクチャ

**どんな技術か**：アプリの中心の業務のロジックを、外の世界から切り離す作り方。「ポートとアダプター」とも呼ぶ。中心は「こういう窓口が欲しい」という Interface だけを決め、HTTP・DB・決済会社といった外の相手とのやりとりは、その窓口に合わせて作るアダプターが受け持つ。外から入ってくる側と、中から外へ出ていく側にアダプターが分かれる。

```mermaid
flowchart LR
    subgraph In[入ってくる側]
        HTTP[HTTP]
        WS[WebSocket]
        CMD[管理コマンド]
    end
    subgraph Core[中心]
        UC[usecase]
        DM[domain<br/>Interface]
    end
    subgraph Out[出ていく側]
        DB[(MySQL)]
        PAY[Stripe]
        AI[AI の会社]
    end
    HTTP --> UC
    WS --> UC
    CMD --> UC
    UC --> DM
    DB -.->|Interface を実装| DM
    PAY -.->|Interface を実装| DM
    AI -.->|Interface を実装| DM
```

**なぜ使うか**：

- 決済会社を Stripe からほかへ替えても、usecase と domain を直さずに済む
- テストで DB や Stripe を fake に差し替えられる
- 業務のロジックが Django や SDK の書き方に引きずられない

**MyUs での使い方**：

- 入ってくる側は `adapter/inbound/`。django-ninja の router と WebSocket の consumer
- 出ていく側は `adapter/outbound/`。DB の `db/`、決済の `payment/`、AI の `ai/` に分ける
- 窓口は domain の `interface.py`。決済は `PaymentInterface`、AI は `AiInterface`

詳しくは [architecture.md](architecture.md) の「レイヤー構成」。

#### レイヤードアーキテクチャ

**どんな技術か**：コードを役目ごとの層に分け、依存してよい向きを1方向に決める作り方。上の層は下の層を使ってよいが、下の層は上の層を知らない。

層ごとの役目と依存してよいものは [backend.md](backend.md) の「層の責務」にある。

**なぜ使うか**：変更の影響が広がる向きが決まるので、どこを直せばよいか迷わない。domain は I/O を持たないので、DB を立てずにテストできる。

**MyUs での使い方**：依存は adapter → usecase → interface の向きだけ。usecase から Django のモデルや Pydantic の schema を直接使わない。詳しくは [backend.md](backend.md) の「層の責務」。

#### ドメイン駆動設計（DDD）

**どんな技術か**：業務の言葉と考え方をそのままコードの形にする設計の考え方。業務のまとまりごとにコードを分け、画面・docs・コードで同じ言葉を使う。この同じ言葉のことを「ユビキタス言語」と呼ぶ。

**なぜ使うか**：話している言葉とコードの名前がずれると、仕様の取り違えが起きる。業務のまとまりで分けると、1つの機能を直すときに見る場所が少なくて済む。

**MyUs での使い方**：

- `domain/<ドメイン>/` に、Data・Interface・ルール・集約をまとめて置く
- 画面の文言・docs・コメント・PR は [ubiquitous.md](ubiquitous.md) の言葉で書く
- ルールは `validation.py` の `validate` に置き、repository が保存の前に必ず呼ぶ

DDD の部品のうち、MyUs で使っているのは「ユビキタス言語」「Repository」「集約」。Entity と Value Object は分けず、どれも `frozen` の dataclass の Data にしている。詳しくは [backend.md](backend.md) の「ドメイン」。

---

### 部品の作り方

#### Repository パターン

**どんな技術か**：データの保存と読み出しを、コレクションを扱うような窓口に隠す作り方。使う側は SQL や ORM を知らずに「この ID のものをちょうだい」「これを保存して」と頼むだけになる。

**なぜ使うか**：usecase が DB の書き方に依存しなくなる。テストでは、メモリの上で動く fake の repository に差し替えられる。

**MyUs での使い方**：Interface は雛形の `domain/search_tag/interface.py` に合わせ、`get_ids`・`bulk_get`・`bulk_save`・`bulk_delete`・`count` の形にそろえる。まず `get_ids` で ID だけを取り、`bulk_get` でまとめて Data にする2段の形にする。ID の list をまとめて読むので、1件ずつ問い合わせずに済む。詳しくは [backend.md](backend.md) の「ドメイン」 の「Interface」と [backend.md](backend.md) の「Repository層」。

#### 依存性の注入（DI）

**どんな技術か**：部品が使う相手を、部品の中で作らずに外から渡してもらう作り方。「Interface と実装の対応表」を1か所に持ち、そこから取り出す。

**なぜ使うか**：usecase は Interface だけを知っていればよく、実装を替えるときは対応表を直すだけで済む。テストでは対応表を fake に差し替える。

**MyUs での使い方**：Python の `injector` を使い、対応表は `injectors/module.py` に置く。usecase は adapter/outbound の実装を直接 import しない。

#### DTO とデータの組み替え

**どんな技術か**：層の境目で受け渡すためだけの、ふるまいを持たない入れ物の型。DTO は Data Transfer Object の略。

**なぜ使うか**：API の入出力の形と、業務のロジックが扱う形を別々に変えられる。API の項目を足しても、usecase まで直さずに済む。

**MyUs での使い方**：

| 型 | 置き場 | 使う所 |
|---|---|---|
| schema の `XxxIn`・`XxxOut` | `adapter/inbound/<ドメイン>/schema.py` | API の入出力。Pydantic |
| `XxxDTO` | `usecase/<ドメイン>/dto.py` | adapter と usecase の受け渡し |
| `XxxData` | `domain/<ドメイン>/data.py` | 業務のデータ。repository の入出力 |
| Django のモデル | `db/models/` | DB のテーブル。repository の中だけ |

詳しくは [backend.md](backend.md) の「型定義」。

---

### エラーと型

#### Result 型

**どんな技術か**：関数の結果を「成功と値」か「失敗とエラー」のどちらかを持つ型で返す作り方。例外を投げないので、失敗がありうることが関数の型に出る。Rust の `Result` や、関数型の言語でよく使う形。

```python
ret = repo.bulk_get(ids)
if ret.is_err:
    return Result.err(ret.err_value)

objs = ret.ok_value
```

**なぜ使うか**：例外はどこから飛んでくるか型を見てもわからず、捕まえ忘れに気づけない。Result なら、失敗を扱わないと値を取り出せないので、扱い忘れを mypy と読む人が見つけられる。

**MyUs での使い方**：

- BE の repository と usecase は `Result[T, E]` を返し、例外を投げない
- 思いがけない例外は `@Result.shield_exception()` で `FatalError` に変える
- エラーの種類は `ValidationError`・`ForbiddenError`・`NotFoundError`・`ConflictError`・`HistoryCorruptedError`・`FatalError` の共通の型を使い、HTTP のステータスに変えるのは adapter だけ
- FE の `api/` は `neverthrow` の `Result` で返す

詳しくは [backend.md](backend.md) の「エラーハンドリング（Result型）」。

#### 判別共用体と網羅のチェック

**どんな技術か**：「いくつかの型のうちどれか1つ」を表す型。状態ごとに別の型を作り、`match` で分ける。すべての場合を扱ったかを型チェッカーに確かめさせられる。

```python
match state:
    case ActiveSubscription() | PastDueSubscription():
        ...
    case IncompleteSubscription() | EndedSubscription():
        ...
    case _:
        assert_never(state)
```

**なぜ使うか**：1つの型に `status` と `None` になりうる項目をたくさん持たせると、「解約済みなのに次の更新日がある」のような、ありえない組み合わせを作れてしまう。状態ごとに型を分ければ、その状態にある項目だけを持てる。状態を足したときに、扱い忘れの `match` を mypy が教えてくれる。

**MyUs での使い方**：集約の `state.py` で、サブスクリプションは `IncompleteSubscription`・`ActiveSubscription`・`PastDueSubscription`・`EndedSubscription` に分ける。決済は `| None` の代わりに判別共用体や `Failed` の型で表す。詳しくは [myus.md](myus.md) の「決済システム」の「方針」。

---

### 決済の仕組み

決済だけは、お金の動きを後から確かめられることが大事なので、Event Sourcing と CQRS で作っている。メディア・コメント・フォロー・通知などは履歴に業務の意味がないので、ふつうのテーブルの CRUD のままにしている。

#### Event Sourcing

**どんな技術か**：今の状態を上書きして保存するのではなく、「起きたこと」をイベントとして順に追記していき、今の状態はイベントを最初から当て直して作る作り方。銀行の通帳に近い。残高だけを書き換えるのではなく、入金と出金の行を足していき、残高はその合計で出す。

```mermaid
flowchart LR
    E1[開始した] --> E2[有効になった] --> E3[更新した] --> E4[解約を予約した]
    E4 -.->|最初から当て直す| S[今の状態<br/>契約中・期間の終わりに解約]
```

| ふつうの保存 | Event Sourcing |
|---|---|
| `status = "active"` を上書きする | 「有効になった」を追記する |
| 前の状態は消える | すべての履歴が残る |
| なぜ今の状態なのかがわからない | どの順に何が起きたかを追える |
| 読む形はテーブル1つ | 読む形は投影でいくつでも作れる |

**なぜ使うか**：

- お金の動きを、いつ何が起きたかの事実として残せる。帳簿や問い合わせのときに、後から確かめられる
- 読む形のテーブルが壊れても、イベントを流し直せば作り直せる
- 決済会社から順番どおりに届かない webhook も、集約が今の状態と比べて判断できる

**MyUs での使い方**：

- イベントは `es_event` に追記だけで保存する。集約の種類と ID と、その中の順番 `seq` を持つ
- 決済会社から届いた事実は `PaymentEvent` に、集約の履歴は `es_event` に残し、この2つを正とする
- 集約に書き込む共通の手順は `usecase/es/convert.py` の `handle_command`。履歴を読み、`replay` で状態を作り、`decide` でイベントを決め、追記する

詳しくは [myus.md](myus.md) の「決済システム」と、[roadmap.md](roadmap.md) の「Event Sourcing + CQRS」。

#### 集約

**どんな技術か**：一緒に正しさを守らないといけないデータのまとまり。1つの集約の中の変更は、まとめて1回で行う。Event Sourcing では、イベントの履歴を集約ごとに持つ。

**なぜ使うか**：「解約した後に、もう一度解約はできない」のようなルールを、1つの集約の中だけで判断できる。ほかの集約を同時に見なくてよいので、ルールが散らばらない。

**MyUs での使い方**：今は4つ。

| 集約 | 置き場 | 扱うもの |
|---|---|---|
| Subscription | `domain/payment/subscription/` | 料金プランとメンバーシップの契約 |
| Transaction | `domain/payment/transaction/` | 支払と返金 |
| Payout | `domain/payment/payout/` | 決済会社から銀行への入金 |
| Ledger | `domain/payment/ledger/` | 決済会社と会計年度ごとの帳簿 |

集約の ID は、決済会社の ID のように自然に決まるものから作る。たとえば `stripe:sub_xxx`。詳しくは [backend.md](backend.md) の「集約」。

#### decide と apply

**どんな技術か**：集約を2つの純粋な関数で書く形。純粋な関数とは、同じ入力なら必ず同じ結果を返し、DB や時計や外の API に触れない関数のこと。

| 関数 | 入力 | 出力 | 役目 |
|---|---|---|---|
| `decide` | 今の状態と、やりたいこと | 起こすイベントの list か、エラー | 遷移してよいかを判断する |
| `apply` | 今の状態と、イベント1つ | 次の状態 | イベントを当てる。判断はしない |
| `replay` | イベントの履歴 | 今の状態 | `apply` を最初から順に当てる |

**なぜ使うか**：DB も Stripe も要らずにテストでき、同じ履歴からはいつも同じ状態になる。今の日時や採番は呼び出し側が渡すので、結果がぶれない。

**MyUs での使い方**：集約のディレクトリを `state.py`・`event.py`・`decide.py`・`apply.py` に分ける。値のルールは `validate`、状態遷移のルールは `decide.py` に置く。

#### CQRS

**どんな技術か**：書き込みの形と読むための形を分ける作り方。Command Query Responsibility Segregation の略。書き込みはルールを守ることに向いた形、読むほうは画面に出しやすい形にする。

```mermaid
flowchart LR
    subgraph Write[書き込み・Command]
        C[コマンド<br/>解約する など] --> A[集約<br/>decide] --> ES[(es_event)]
    end
    subgraph Read[読む・Query]
        P[Projector] --> Q[(Subscription<br/>UserPlan など)]
        Q --> UI[画面]
    end
    ES --> P
```

**なぜ使うか**：Event Sourcing のイベントの並びは、そのままでは画面に出しにくい。読むための形を別に作れば、一覧や集計を速く出せる。読む形が増えても、書き込みのルールには触れない。

**MyUs での使い方**：書き込みは集約と `es_event`、読むのは `Subscription`・`UserPlan`・`PaymentTransaction`・`PaymentPayout`・`PaymentLedgerEntry` などのテーブル。今は追記と同じトランザクションで読む形も保存するので、書いた直後に画面へ出る。読み出し専用の usecase を分けることと、非同期の投影は [roadmap.md](roadmap.md) で保留にしている。

#### Projector と投影

**どんな技術か**：イベントや集約の状態から、読むためのテーブルを作る部品を Projector、作られたテーブルを投影と呼ぶ。CQRS の読むほうを作る役目。

**なぜ使うか**：投影はいつでも捨てて作り直せる。読む形を変えたいときは、Projector を直してイベントから作り直せばよい。

**MyUs での使い方**：

- Projector は usecase の `project_<集約>_data` に置く
- どのイベントまで反映したかを `es_projection_progress` に、投影と同じトランザクションで保存する。反映済みより進んでいないときは保存しないので、同じイベントを2回当てても結果が変わらない
- `reproject` コマンドで `es_event` から作り直せる。worker を止めてから流す

#### Inbox

**どんな技術か**：外から届いたメッセージを、まず受け取った記録として保存し、処理は後で別に行う作り方。

**なぜ使うか**：webhook の中で重い処理をすると、時間がかかって決済会社に失敗と見なされ、送り直される。受け取りと処理を分ければ、受け取りはすぐ返事をでき、処理に失敗しても記録から何度でもやり直せる。

**MyUs での使い方**：`/payment/webhook` は署名を確かめて `PaymentEvent` に記録し、すぐ 200 を返す。worker の `process_payment_events` があとで反映し、失敗したら再試行する。間隔・回数・戻し方は [myus.md](myus.md) の「決済システム」。

#### Outbox

**どんな技術か**：DB への書き込みと「ほかへ知らせる」ことを確実にそろえるため、知らせる内容も同じトランザクションで DB に書いておき、別の worker が後で配る作り方。

**なぜ使うか**：DB に書いた直後にメッセージを送ると、片方だけ成功することがある。同じトランザクションで書けば、両方そろうか、両方ないかのどちらかになる。

**MyUs での使い方**：確定したイベントの配信の記録として `es_outbox` を持つ。読む worker は、非同期の Projector が要るようになったら作る。それまでは使っていない。

#### 冪等性と冪等キー

**どんな技術か**：同じ操作を何回行っても、1回行ったときと結果が同じになる性質を冪等性と呼ぶ。冪等キーは、外の API に「この依頼はこの ID のもの」と伝えるための値。同じキーで2回頼まれても、相手は2回目を同じ依頼として扱う。

**なぜ使うか**：通信が切れて結果がわからないとき、もう一度頼んでも二重に課金や解約がされないようにする。

**MyUs での使い方**：

- 解約は、まず集約に解約の要求を記録し、そのイベントの ID を冪等キーにして Stripe を呼ぶ。結果がわからないまま残った要求は、次の解約で同じキーで呼び直す
- 同じ webhook は `PaymentEvent` の `(provider, event_id)` の一意制約で1回だけ処理する
- 集約は、古い事実や同じ状態ではイベントを生まないので、同じ事実が2回届いても状態は変わらない

#### 楽観ロック

**どんな技術か**：書き込む前に行を押さえて待たせるのではなく、「読んだときから誰も書いていなければ書く。誰かが先に書いていたら、やり直す」という作り方。

**なぜ使うか**：ぶつかることがめったにないなら、待たせるロックより速く、デッドロックも起きない。

**MyUs での使い方**：`es_event` の `(aggregate_type, aggregate_id, seq)` の一意制約でぶつける。2つの処理が同じ集約の同じ `seq` に追記しようとすると片方が失敗し、`handle_command` が履歴を読み直してもう一度判断する。3回まで繰り返す。

#### イベントの版とスキーマの検査

**どんな技術か**：イベントは消さずに何年も残すので、形を変えると昔のイベントが読めなくなる。そこで、イベントの名前に版を付け、保存した形と比べて読めなくなる変更を止める。

**なぜ使うか**：Event Sourcing では、昔のイベントを読めなくなると、状態も投影も作り直せなくなる。

**MyUs での使い方**：イベントの名前は `Subscription.CancellationRequested.V1` のように版を付ける。`export_event_schema` で出した JSON スキーマと今の型を `tests/test_schema_compatibility.py` で比べ、読めなくなる変更をテストで止める。

#### 帳簿と事実索引

**どんな技術か**：帳簿の明細を書き換えずに追記だけで持ち、間違いは逆の金額の行を足して打ち消す作り方。事実索引は、「この支払はもう記帳した」のような事実を一意に引くための、追記だけのテーブル。

**なぜ使うか**：確定申告や入金の照合のときに、いつ何を記帳したかがそのまま残る。同じ支払を二重に記帳しない。

**MyUs での使い方**：Ledger 集約は決済会社と会計年度ごとに分け、閉じた年度には記帳しない。売上・返金・決済手数料を、符号付きの金額と消費税額で持つ。記帳した明細は `es_ledger_entry_index` に残し、`export_ledger` で CSV に出す。

---

### 通信と処理

#### ASGI と WebSocket

**どんな技術か**：ASGI は、Python の Web サーバーとアプリをつなぐ非同期の決まり。WebSocket は、ブラウザとサーバーがつなぎっぱなしで、どちらからでもメッセージを送れる通信。

**なぜ使うか**：チャットは、ほかの人のメッセージがすぐ届く必要がある。ふつうの HTTP だとブラウザが何度も問い合わせることになる。

**MyUs での使い方**：本番は uvicorn、開発は Daphne で、HTTP と WebSocket の両方を受ける。WebSocket は Django Channels の consumer で受け、Redis の Channel Layer で、同じチャットを開いているほかの接続にも配る。

#### Webhook

**どんな技術か**：外のサービスで何かが起きたときに、そのサービスがこちらの URL に HTTP で知らせてくる仕組み。

**なぜ使うか**：支払の成功や更新は Stripe の側で起きるので、こちらから何度も問い合わせずに知ることができる。

**MyUs での使い方**：`/payment/webhook` で受け、署名を確かめてから `PaymentEvent` に記録する。上の「Inbox」を見る。

#### worker による非同期の処理

**どんな技術か**：時間のかかる処理を、リクエストの中ではなく、別に動き続けるプロセスで行う作り方。

**なぜ使うか**：動画の変換のように何分もかかる処理を、画面を待たせずに行える。失敗しても、記録から後でやり直せる。

**MyUs での使い方**：

| worker | コマンド | すること |
|---|---|---|
| `myus_worker` | `process_payment_events` | 決済のイベントを反映する |
| `myus_encoder` | `encode_videos` | 動画を HLS に、オーディオを MP3 に変換する |
| `myus_notifier` | `notify_chat_expiring` | 有料チャットの期限を知らせる |

どれも DB を決まった間隔で読む形で始めている。件数が増えたら Redis Streams か SQS を考える。

#### JWT と Cookie

**どんな技術か**：JWT は、ログインした人の情報と有効期限を署名つきで持つトークン。サーバーは署名を確かめるだけで、誰のリクエストかがわかる。

**なぜ使うか**：毎回 DB でセッションを引かずに、ログインを確かめられる。Cookie に入れて JavaScript から読めなくすれば、トークンを盗まれにくい。

**MyUs での使い方**：access は1日、refresh は30日。ログアウトでトークンの `jti` を Redis で失効させ、パスワードを変えると前のトークンは使えなくなる。詳しくは [myus.md](myus.md) の「セキュリティ設計」。

---

### メディアとフロントエンド

#### HLS

**どんな技術か**：動画を数秒ずつの小さなファイルに分け、目次のファイルと一緒に配る配信の方法。HTTP Live Streaming の略。

**なぜ使うか**：全部を落とす前に再生を始められ、見たい所へ飛んでもその部分だけを落とせばよい。CDN にそのまま載せられる。

**MyUs での使い方**：動画は変換する前のまま保存し、`myus_encoder` が ffmpeg で HLS に変換する。再生は video.js。

#### SPA

**どんな技術か**：最初に1枚の HTML と JavaScript を読み、そのあとの画面の切り替えはブラウザの中で行うアプリ。Single Page Application の略。データは API から JSON で受け取る。

**なぜ使うか**：画面の切り替えが速く、プレイヤーを止めずにページを移るミニプレイヤーのような動きを作れる。静的なファイルなので、S3 と CloudFront から安く配れる。

**MyUs での使い方**：React 19・TypeScript・Vite で作り、React Compiler でメモ化を任せる。詳しくは [frontend.md](frontend.md)。

#### サーバーの状態のキャッシュ

**どんな技術か**：API から取ったデータを、画面の状態とは別にキャッシュとして持ち、取り直す時期や同じ問い合わせのまとめを任せる作り方。

**なぜ使うか**：同じデータを画面ごとに取り直さずに済み、読み込み中・失敗の扱いもそろう。書き込んだ後にどのキャッシュを捨てるかを1か所で決められる。

**MyUs での使い方**：TanStack Query を使う。詳しくは [frontend.md](frontend.md) の「データ取得（TanStack Query）」。

#### 型のついたルーティングと loader

**どんな技術か**：URL とその引数を型で持つルーティング。loader は、ページを出す前にそのページのデータを取っておく関数。

**なぜ使うか**：リンクの URL や引数の間違いを型チェックで見つけられる。ページを開いてからデータを取りに行くより、表示が速い。

**MyUs での使い方**：TanStack Router を使い、ルートは `lib/routes.tsx` にまとめる。ページごとに loader でデータを先に取る。

#### CSS Modules

**どんな技術か**：CSS のクラス名を、ファイルごとに自動でほかとぶつからない名前に変える仕組み。

**なぜ使うか**：ほかの部品のスタイルを、知らずに上書きしてしまうことがなくなる。

**MyUs での使い方**：部品とページのスタイルは SCSS の `.module.scss` にする。詳しくは [css.md](css.md)。

---

### ID とインフラ

#### ULID

**どんな技術か**：作った時刻の順に並ぶ、26文字の一意な ID。UUID と同じように衝突しにくく、文字列の順に並べると作った順になる。

**なぜ使うか**：連番の ID を URL に出すと、件数や、ほかの人の作品の ID を推測される。

**MyUs での使い方**：DB の主キーは自動採番の数にし、URL や API で外に出す ID は `ulid` にする。`/advertise/{ulid}` など。

#### IaC

**どんな技術か**：サーバーやネットワークの構成をコードで書き、そのコードから作る作り方。Infrastructure as Code の略。

**なぜ使うか**：画面で手で作った設定は、何を変えたかが残らない。コードにすれば、変更を PR で確かめられ、同じ構成を作り直せる。

**MyUs での使い方**：Terraform を `infra/aws/` に置き、GitHub Actions の `infra.yml` で流す。詳しくは [infrastructure.md](infrastructure.md) の「IaC（Terraform）」。

#### CDN

**どんな技術か**：世界の各地に置いたサーバーにファイルの写しを持たせ、ユーザーの近くから配る仕組み。

**なぜ使うか**：画面と動画が速く届き、アプリのサーバーの負荷も減る。

**MyUs での使い方**：CloudFront から、FE のファイルと S3 のメディアを配る。販売するファイルは配信しない保存先に置き、期限つきの署名付き URL でだけ渡す。構成の図は [aws-architecture.html](aws-architecture.html)。
