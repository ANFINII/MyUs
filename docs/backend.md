# バックエンドの決まり

## 型ヒント

- すべての関数・メソッドに型ヒントを付ける。router の関数 `@staticmethod` の戻り値だけは、API の型を `response={...}` に書くので付けない
- 変数は、型が暗黙に分かるなら注釈しない。外すと型チェックが通らないときだけ書く

## 命名規則

| 対象 | 規則 | 例 |
|------|------|-----|
| 定数 | UPPER_SNAKE_CASE | `MAX_FILE_SIZE` |
| プライベート | 先頭に `_` | `_internal_method()` |
| Django Model | 単数形 | `User`・`Video` |
| テーブル・列・インデックス | [database.md](database.md) | `created_at`・`ix_comment_parent` |
| 共通の部品 | `common.py` | `domain/media/common.py`・`adapter/outbound/db/common.py`・`utils/functions/common.py` |

- 中身が分からない名前は使わない: `index.py`

### `_data` の付く関数

`_data` は Data を扱う関数に付け、どの層かは動詞で見分ける。

| 層 | 動詞 | injector | 例 |
|------|------|------|-----|
| adapter/outbound/db の `_convert.py` | Model → Data は `convert`、Data → Model は `marshal` | 使わない | `convert_data`・`marshal_data`。複数あるときは `profile_data`・`marshal_profile_data` |
| usecase の補助の関数 | 取る `get`・作る `create`・保存と更新 `save`・消す `delete` | 使う | `get_user_data`・`save_comment_data` |
| usecase の入口 | `get`・`create`・`update`・`delete` など | 使う | `get_user`・`create_video`。`_data` を付けない |

- usecase の `convert.py` で injector を使う関数は、すべて `_data` で終える
- Repository を取り出す関数は `get_xxx_repository` とし、`_data` を付けない
- Data 以外を変換する関数は `_data` を付けない: `convert_content`・`marshal_outbox`

### router のメソッド

`adapter/inbound` の `router.py` のメソッドは、レコードに何をするかの動詞で名付け、HTTP もそれに合わせる。並び順は [order.md](order.md) の「決まった並び」。

| していること | 動詞 | HTTP | 例 |
|------|------|------|-----|
| 作る | `create` | POST | `create_view`・`create_poll_vote` |
| 一覧を読む | `list` | GET | `list_me`・`list_child` |
| 1件を読む | `get` | GET | `get_me`・`get_hires` |
| 書き換える | `update` | PUT | `update_subscription` |
| 消す | `delete` | DELETE | `delete_notification` |
| 作る・書き換える・消すが今の状態で決まる | `save` | POST | `save_follow`・`save_reaction` |

- 自分のものは `_me` を付ける。公開のものが無ければ付けない
- 本人だけの API も公開の API と同じ class に置く。URL は `/media/video/me` のようにし、作成・更新・削除は公開と同じ URL に置く
- 下のリソースは「動詞_名詞」にする: `get_hires`・`create_poll_vote`
- 一覧を返すものを `get` にしない
- 名詞は単数にする。`list` が複数を表す: `list_follower`
- HTTP の名前・`toggle`・`manage` は使わない
- 決済も上の動詞にする: `create_subscription_cancel`・`delete_subscription_cancel`・`create_webhook`
- 認証だけは、その操作の動詞を使う: `signup`・`login`・`logout`・`refresh`・`withdrawal`・`reset_password`
- 一覧の検索の条件は `common/schema.py` の `SearchIn` を `Query[SearchIn]` で受ける
- ほかにもクエリが2つ以上あるときは `XxxIn` を作って `Query[XxxIn]` で受ける: `AnalyticsIn`

## インポート

- `import X` は section に関係なく、すべて `from` より上に置く
- `from X import Y` は section 順: 標準ライブラリ → サードパーティ → Django → プロジェクト内の絶対パス → 同じ層の相対パス
  - 各 section の中はモジュールのパスの名前順
- 同じ層の中は相対パス、層をまたぐものは `myus.` から始まる絶対パスにする
  - 層は `adapter/inbound`・`adapter/outbound`・`domain`・`usecase`・`injectors`・`utils`・`db`
  - 相対パスは近い順に `.` → `..` → `...`。同じ深さの中は名前順
  - `config/`・`tests/` からは絶対パス
- `from x import a, b, c` の中身は domain の定義順を保つ。名前順にしない
- `as` は名前がぶつかるときだけ使う
- `ruff check --fix` を勝手に実行しない

## 書き方

- 空チェックは `len(items) == 0`。truthy 判定は使わない
- リスト内包表記は単純な変換だけ。複雑なら for 文

## 画像の変換

- 画像を縮める・重ねる・形式を変えて書き出すのは `utils/functions/image.py` だけで行う。大きさ・縮め方・形式・画質は `convert_image` の引数で分ける

## enum の変換

- 対応がずれうる変換は `utils/functions/map.py` に `match-case` の関数を書き、最後を `case _: assert_never(...)` にする: `price_create_checkout_error`・`locale_path`
  - 残りをすべて同じ値にするなら `case _:` でその値を返してよい: `country_locale`
- 名前か値が同じ enum どうしは `AccessType(media_type.value)` のようにそのまま変換してよい
- ISO のコードは ISO の書き方にする。国 `"JP"`・通貨 `"JPY"`・言語 `"ja"`

## 例外処理

- 広く捕まえるしかない所は `log.error` でスタックトレースを残し、`pyproject.toml` の `per-file-ignores` で `BLE001` を外す
- HTTP ステータスとエラーレスポンスは adapter だけで返す。usecase・domain は `Result` で伝える

## ロギング

- `myus.utils.common.logger` の `log` を使う
- 値は f-string に入れず、キーワード引数で渡す: `log.info("created", user_id=123)`
- エラーのログには `exc=e` を渡す
- 本番は1行の JSON を標準出力にだけ出し、開発は色付きの文字列で出す
- API の入口のログは `log.info("request", ...)` にし、文言に API の名前を書かない
- 文言は英語で、対象の名前を付けない。何の話かはキーワード引数で表し、i18n にしない: `"create failed"` と `object_type=`・`object_id=`
  - 対象を外すと分からなくなるものは `"token expired"` のように残してよい

| レベル | 用途 |
|--------|------|
| `log.info()` | 処理の開始・完了、正常系ガード節 |
| `log.warning()` | 警告、軽度の異常系ガード節 |
| `log.error()` | エラー、危険度が高いガード節 |

ガード節の文言は次にそろえる。

| 状況 | 文言 |
|------|------|
| 見つからない | `"not found"` |
| `owner_id` が違う | `"owner mismatch"` |
| `author_id` が違う | `"author mismatch"` |
| まとめて取って、見つからないか持ち主が違う | `"not found or owner mismatch"` |

`not found` のレベルは、なぜ無いのかで分ける。

| 状況 | レベル |
|------|------|
| 見に来たら無かった。詳細・閲覧数・一覧など | `info` |
| 作成・更新・削除しようとした相手が無かった | `warning` |
| あるはずのものが無かった。ログイン中のユーザー・保存した直後のデータなど | `error` |

## アーキテクチャ

### 層の責務

| 層 | 責務 | 依存してよいもの |
|------|------|------|
| domain/<ドメイン> | Data・Interface・`validation.py` | utils |
| domain/<ドメイン>/<集約> | Event Sourcing の集約。I/O を持たない関数 | Data, utils |
| usecase | ビジネスロジック、複数 repository の協調 | interface。injector 経由で取る |
| adapter/inbound | リクエストとレスポンスの変換、認証チェック。`adapter/inbound/<ドメイン>/` に `router.py`・`schema.py`・`convert.py` | usecase, DTO, domain の Data・`PageOption`・定数 |
| adapter/outbound/db | Repository の実装 | Django ORM, interface |
| adapter/outbound/payment | 決済会社の Interface の実装。Stripe は `stripe/` | interface, 外部の SDK |
| adapter/outbound/ai | AI の Interface の実装。`claude/`・`gemini/`・`openai/` | interface, 外部の SDK |
| adapter/outbound/live | ライブの配信サービスの Interface の実装。Amazon IVS は `ivs/` | interface, 外部の SDK |
| utils | どの層からも使う関数・定数・enum | なし。domain・injector・usecase を import しない |

- adapter → usecase → interface の方向にだけ依存する
- usecase は Interface を injector から取る。adapter/outbound の実装を import しない
- usecase から adapter の型を import しない: `HttpRequest`・schema の `XxxIn`。入力は adapter で DTO に組み替える
- usecase から Django のモデルや `authenticate` を直接使わない。Repository の Interface を通す
- JWT・メール・フロントの URL のように設定やライブラリを使う処理は `utils/functions` の関数にする: `decode_token`・`send_template_mail`・`create_frontend_url`
- domain に触れる補助の関数は `utils` に置かず、usecase の `convert.py` に置く
- usecase は `usecase/<ドメイン>/` にし、ディレクトリを adapter/inbound とそろえる
  - `core.py`: adapter・コマンドから呼ぶ関数。管理画面から呼ぶ本人だけの関数も置く
  - `convert.py`: adapter から呼ばない補助の関数。補助の関数がなければ作らない
  - `core.py` が `convert.py` を使う向きだけにする
  - adapter からも呼ぶ関数は、ほかの usecase から使っていても `core.py` に置く: `get_user_data`・`get_channel_data`
  - `convert.py` の頭に `_` を付けない。`_convert.py` は adapter/outbound で同じディレクトリの中だけで読むもの
  - いくつかで使う補助は `usecase/media/common.py`・`usecase/payment/common.py`・`usecase/analytics/common.py` に置く
- 大きい `media/`・`payment/` は種類ごとのディレクトリに分ける: `usecase/media/main/video/`・`usecase/payment/subscription/`
- `media/` の下は次のように分け、adapter/inbound も同じにする

| ディレクトリ | 置くもの |
|------|------|
| `media/` の直下 | ホーム・閲覧・閲覧数 |
| `media/main/` | 作品そのものの6種類。種類をまたぐ型は `adapter/inbound/media/main/schema.py` |
| `media/metadata/` | カテゴリ・ハッシュタグ・親作品と関連作品 |
| `media/interaction/` | コメント・メッセージ |
| `media/collection/` | シリーズ・プレイリスト・後で見る |

- 投稿者の集計にだけ書く視聴時間は `analytics/` に置く

### ディレクトリ構成

| ディレクトリ | 役割 |
|---|---|
| `config/` | 設定・`urls.py`・`asgi.py`・ミドルウェア |
| `myus/` | アプリのパッケージ。パッケージ名は `myus` |
| `tests/` | pytest。パッケージの外に置く |
| `static/` | 管理画面の CSS・画像 |
| `templates/` | 管理画面の上書き・メールの文面 |
| `myus/adapter/inbound/common/` | どの router も使う `ErrorOut`・`SuccessOut` など |
| `myus/adapter/inbound/websocket/consumer.py` | WebSocket の consumer |
| `myus/adapter/inbound/routers.py` | ルーターをまとめて登録する |
| `myus/injectors/` | interface と実装の対応付け `module.py` |
| `myus/utils/` | `common/` の `Result`・logger、`constants/`・`enum/`・`functions/` |
| `myus/db/` | `models/`・`migrations/`・`management/commands/`・`admin.py`・`checks.py` |
| `myus/backends.py` | 管理画面のログインの backend |

- Django の app の `label` の `myus` とテーブル名は変えない

### Repository 層

- 入出力は Data にする。Django ORM のモデルを返さない
- `get_ids` は `page_queryset` でページを切り、`values_list("id", flat=True)` で ID だけを返す
- `bulk_get` は `sort_ids` で、受け取った `ids` の順に並べ直して返す
- `bulk_get`・`bulk_save` は、空の list を受けたら DB を読まずに `Result.ok([])` を返す
- 変換の関数は `_convert.py` に置く。名前は「`_data` の付く関数」、並び順は [order.md](order.md)

### bulk 操作

- `bulk_save` は `adapter/outbound/db/common.py` の `get_save_new_ids` で保存する
  - `pk is None` の行は `save(force_insert=True)` で INSERT し、既存の行は `bulk_create(update_conflicts=True)` で upsert する
  - 新しく振られた ID を返す。`transaction.atomic()` は `get_save_new_ids` の中に入っている
  - 関連テーブルと一緒に保存するときは、両方を `transaction.atomic()` で包む
- upsert の `update_fields` に、閲覧数・件数などのカウンタを入れない。`save_view_count` のような専用のメソッドで、その項目だけを `QuerySet.update()` で書く
- `updated_at` の `auto_now=True` の列は `update_fields` に入れる
- ID を事前に採番しない。`ALTER TABLE ... AUTO_INCREMENT` を使わない

## ドメイン

`myus/myus/domain/` の決まり。domain はドメインごとのディレクトリに、Data・Interface・ルール・集約を置く。ほかの層に依存せず、I/O を持たない。

### ファイルの置き方

| ファイル | 置くもの |
|---|---|
| `domain/<ドメイン>/data.py` | Data |
| `domain/<ドメイン>/interface.py` | Repository の Interface と、`FilterOption`・`SortOption`・`PageOption`・`SortType` |
| `domain/<ドメイン>/validation.py` | 保存前に確かめる `validate` と、ルールに使う定数 |
| `domain/<ドメイン>/<集約>/` | Event Sourcing の集約 |
| `domain/media/common.py` | メディアに共通の検索の条件と定数 |
| `domain/payment/plan.py` | 料金プラン。コードの定数で持つ |
| `domain/advertise/price.py` | 全体広告の料金。コードの定数で持つ |

- ドメインの中を分けるときは `domain/payment/customer/` のように入れ子にし、同じファイルの置き方にする
- テーブルごとに domain を作らない。持ち主がいるものは、持ち主のドメインの集約に入れる
- 集約に入れた子は、ルートの Data が持つ。子のための Interface のメソッドは足さない。値段の版のように読み分けたいときは、`ProductData` の `price`・`past_prices` のように、Data に持たせて選ぶ
- 集約のルートに入らない子のテーブルは、持ち主のディレクトリの下に子のディレクトリを切り、別の Interface と Repository を持たせる: `domain/analytics/daily/`・`domain/analytics/viewer/`、`adapter/outbound/db/analytics/daily/`・`viewer/`。ルートの Data に含めるものだけ、持ち主の集約に入れる
- 集約の外で、持ち主の不変条件に関わらず、別に保存するものは、別のドメインとして独立したディレクトリに置く: `domain/payment/customer/`・`adapter/outbound/db/payment/customer/`
- `validation.py` は、ルールがないドメインには作らない
- 外部サービスの実装は domain に置かず `adapter/outbound/<外の相手>/` に置く。domain には Interface とやりとりする Data だけを置く
- DB に触れない処理、たとえばキャッシュは Interface を作らず `utils/functions` の関数にする
- domain が import してよいのは、Data・ほかのドメインの Data と定数・`utils` だけ。ほかのドメインは相対パス、`utils` は絶対パス

### Data

- `@dataclass(frozen=True, slots=True)` にし、名前は `Data` で終える。入力や結果の型も同じ: `SellerOnboardData`・`CheckoutCreatedData`。Data を付けないのは `db/models/` の Django のモデルだけ
- フィールドに初期値を付けない
- フィールドの並びは [order.md](order.md) の「型の項目」
- 1 つのファイルに複数の Data があるときは、ルートの Data を一番上に置き、子の Data をフィールドの出てくる順に続ける: `ProductData` → `ProductItemData` → `PriceData` → `PriceExternalData`。あとで定義する型を参照してよい
- 依頼と結果の組は、Interface のメソッドの順に並べる。組の中は、依頼 → 成功 → 失敗 → `type XxxResult`: `PriceCreateData` → `PriceCreatedData` → `PriceCreateFailedData` → `PriceCreateResult`
- メソッドを持たない
- 作るときに確かめない。`__post_init__`・ファクトリ・`PositiveMoney` のような型は使わない

### Interface

雛形は `domain/search_tag/interface.py`。新しく足すときも、今ある Interface と同じ名前・引数・戻り値にそろえる。

| メソッド | 決まり |
|---|---|
| `get_ids(filter, sort, page)` | 必ず置く。条件に合う ID を返す |
| `bulk_get(ids)` | 必ず置く。ID の順に Data を返す |
| `bulk_save(objs)` | 要るときだけ足す。保存前に `validate` を呼ぶ |
| `bulk_delete(ids)` | 要るときだけ足す |
| `count(filter)` | 要るときだけ足す |

- 戻り値は `Result[T, FatalError]`。例外を投げない
- いったん足したメソッドは、使わなくなっても消さない
- 条件で消す・取る専用のメソッドは作らない。`FilterOption` に条件を足し、`get_ids` から `bulk_delete`・`bulk_get` する
- 今あるメソッドの組み合わせで足りるなら、新しいメソッドを足さない
- `_` で始まる private メソッドを書かない
- `PageOption` の `limit`・`offset` の初期値は0で上限なし。上限がドメインで決まっているものだけ、その値にする: `SEARCH_TAG_MAX_COUNT`・`MEDIA_PAGE_SIZE`

雛形と違う形を認めるのは次の場合だけ。

- `bulk_save` で表せない更新: `save_view_count`・`save_subscriber_count`・`save_follow_count`・設定の `save_setting`・`save_impression`・`save_amount`、ライブの `save_checked_at`、通知の `delete_by_user`・`confirm`
- 集約の履歴: `EventStoreInterface` は `get_aggregate_ids`・`load`・`append`
- 認証: `UserInterface.authenticate`
- メディアの `SortOption`・`FilterOption`: `user_id`・`exclude_id`
- 広告の検索の条件: `domain/advertise/interface.py` に広告用を置く。`SortType` は `ID`・`CREATED_AT` だけで、`FilterOption` に `advertise_type` を持つ
- 外部サービスの窓口 `PaymentInterface`・`AiInterface`・`LiveProviderInterface`: `get_ids`・`bulk_get` を持たない

### ルール

ルールは DB に不正なデータを入れないためのもので、画面向けにしない。画面に出すエラーは FE で扱う。

ルールは `validation.py` の `validate` に書き、repository の `bulk_save` が保存前に必ず呼ぶ。usecase は `validate` を呼ばない。

- 名前は `validate`。1つのファイルに複数あるときは `validate_xxx`
- 確かめて `ValidationError` を返す関数は、保存する値を返すものも `validate_` で始める: `validate_published_at`
- 引数は保存する Data、戻り値は `Result[None, ValidationError]`
- ルールに使う定数は同じ `validation.py` に置く。メディアに共通のものは `domain/media/common.py`
- エラーのキーは `error.titleLength` のようにドメインで分けず共通にし、判定と食い違う名前にしない
- 確かめるのは書き込みだけ。DB から読むとき、つまり `convert_data` では確かめない
- `bulk_save` で止まったら `FatalError` で返す
- 保存前の値や今の日時が要るルールは `validate` とは別の関数にして引数で受け取り、usecase から呼ぶ。今の日時は usecase が `timezone.localtime()` で渡す: `validate_published_at`。作成と更新で関数を分けず、作成では前の値に `None` を渡す
- schema の `Field(max_length=...)` は、入力の形を確かめるものとして残してよい

`domain/media/comic/validation.py`

```python
def validate(obj: ComicData) -> Result[None, ValidationError]:
    if len(obj.title) > MEDIA_TITLE_MAX:
        return Result.err(ValidationError("error.titleLength"))

    return Result.ok(None)
```

`adapter/outbound/db/media/comic/repository.py`

```python
errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
if len(errors) > 0:
    return Result.err(FatalError(f"Invalid Data: {errors}"))
```

#### list を受け取るルール

保存する Data をまとめて見ないと決まらないルールだけ、`validate` が list を受け取る。検索タグの20個まで、など。

- `bulk_save` では1回だけ呼び、書き方は上の `errors` の形にそろえる
- `bulk_save` に渡す list が、ルールの対象をすべて含んでいるときだけ使える
- Data 1つのルールもあるときは、list を受け取る方を `validate_xxx` にする: `validate(obj)` と `validate_count(objs)`

#### DB を見ないと決まらないルール

ルールを持つのは domain にする。

| 分けるもの | 置く場所 |
|---|---|
| ルール。何を満たせば通るかと、だめなときのエラー | `domain/<ドメイン>/validation.py` |
| DB を読む処理 | usecase の `convert.py` の `get_xxx_data` と repository |
| 読んだ値を渡してルールを呼ぶ段取り | usecase の `core.py` |

- `validation.py` は I/O を持たず、DB を読んだ結果を引数で受け取って確かめる
- usecase は値を読んで渡すだけで、判定やエラーのキーを書かない
- リクエストにある参照先の ulid が見つからないのはルールではない。`get_xxx_data` で扱う。`get_category_data` は見つからなければ `FatalError` を返す
- `UniqueConstraint` のような DB の制約は最後の守りとして残す。`IntegrityError` を adapter で `ValidationError` に変えない

#### プランで決まるルール

ユーザーのプランで決まるルールは `validate` に入れない。境の値は domain の定数にし、usecase がプランを読んで確かめる。

| ルール | 境の値 | プランの項目 | 確かめる所 |
|---|---|---|---|
| 1時間以上のハイレゾ | `domain/media/audio/validation.py` の `HIRES_LONG_SECONDS` | `Plan.is_long_hires` | `usecase/media/main/audio/convert.py` の `create_hires_data` |
| `standard_price_max` より高い値段。ブログ・画像・有料チャット | `domain/product/validation.py` の `standard_price_max` | `Plan.is_high_price` | blog の `create_blog`・`update_blog`、picture の `create_picture`・`update_picture`、chat の `create_chat`・`update_chat` |

### テーブルの集約の見本

見本は `domain/product/` と `adapter/outbound/db/product/`。集約に入れるものは、この形にそろえる。

- ルートの Data が、子の Data を持つ: `ProductData` の `items`・`price`・`past_prices`・`price.externals`
- Interface は `get_ids`・`bulk_get`・`bulk_save`・`bulk_delete` の 4 つにする。子のメソッドは足さない
- 子を探す条件は `FilterOption` の項目に足す: `price_ulids`・`price_external_id`・`provider`
- `bulk_save` が、`validation.py` の `validate` で検証し、1 つのトランザクションで子まで保存する
- 読むときは、`queryset()` の `Prefetch` で子を読む
- `_convert.py` は、`convert_data` を一番上にし、あとは定義順にする。`marshal_data` も同じ
- 集約に入らない子は、見本にならわず、上の「ルール」に従う

### 集約

Event Sourcing の集約は `domain/<ドメイン>/<集約>/` に置き、どれも I/O を持たない関数にする。今は `domain/payment/` の `subscription`・`transaction`・`payout`・`ledger`。

| ファイル | 置くもの |
|---|---|
| `state.py` | 状態の型。状態ごとに型を分ける: `ActiveSubscription`・`ClosedPayout` |
| `event.py` | イベントの型 |
| `decide.py` | 今の状態と入力から、起こすイベントを決める。遷移してよいかもここで決める |
| `apply.py` | 状態にイベントを当てる `apply` と、履歴から状態を作り直す `replay` |

- `aggregate/aggregate.py` のような1つのファイルや、型を混ぜた `data.py` にしない
- 値のルールは `validation.py` の `validate`、状態遷移のルールは `decide.py`。遷移は `validate` で確かめない
- 集約から画面が読むテーブルを作る Projector は [architecture.md](architecture.md) の「Projector と投影」

## 型定義

### usecase の入出力: DTO（`usecase/<ドメイン>/dto.py`）

- `@dataclass(frozen=True, slots=True)`。名前は `XxxDTO`、項目は schema の `XxxIn` と同じ
- 作成と更新で項目が違うときだけ `XxxCreateDTO`・`XxxUpdateDTO` に分ける。同じなら1つの `XxxDTO`
- `XxxDTO` が出力などに使われているときは `CommentCreateDTO` のように付けて分ける
- usecase は `XxxIn` を受け取らない。adapter で `VideoCreateDTO(**input.model_dump())` と組み替える
- 項目が1つだけなら DTO を作らず値で渡す

### adapter: Pydantic BaseModel

- 置き場所は `adapter/inbound/<ドメイン>/schema.py`。router の無い型は使う router の `schema.py` に入れる。usecase から import しない
- schema から出力を作る関数は、返す型のドメインの `convert.py` に置く: `convert_author` は `user/convert.py`
- 入力は `In`、出力は `Out`
- 作成と更新で項目が違うときは両方 `XxxCreateIn`・`XxxUpdateIn` にし、作成だけ `XxxIn` にしない。同じか片方しかないときは1つの `XxxIn`
- 語幹は DTO と同じにする。片方しかなくても DTO が `XxxCreateDTO` なら合わせる

## エラーハンドリング（Result 型）

### Repository・usecase

- Interface・Repository・usecase は `Result[T, E]` を返す: `from myus.utils.common.result import FatalError, NotFoundError, Result`
- 公開メソッド・usecase 関数に `@Result.shield_exception()` を付け、想定外の例外を `FatalError` に変える
- Result を受けたらその場で `is_err` を確かめ、Err ならそのまま返す
- 受ける変数名は、1つなら `ret`、複数なら `ids_ret`・`follows_ret`
- `injector.get` で取る Repository の変数名は、メインのリソースなら `repo`、ほかは `category_repo`・`user_repo`。外部サービスの `PaymentInterface` も同じ
- `ok_value` は `ids = ids_ret.ok_value` のように変数に取り出してから使う
- 複数の書き込みを1つのトランザクションにするときは、書き込みを `Result` を返す関数に切り出し、`utils/functions/transaction.py` の `atomic_result` に渡す。Err か例外でロールバックする
  - 切り出す関数は `create_xxx_data`・`save_xxx_data`・`delete_xxx_data` と名付け、`@Result.shield_exception()` を付ける。置き場所は似た関数の隣か、ファイルの末尾
  - usecase で `with transaction.atomic():` と `transaction.set_rollback(True)` を使わない
- 数の上限を確かめてから保存するときは、確認と保存を1つの関数に切り出し、`utils/functions/lock.py` の `lock_result` に渡す。同じ名前の処理は1つずつ進む。`atomic_result` と使うときは、`lock_result` を外側にする

### エラー型

- `utils/common/result/errors.py` の共通型を使う。usecase ごとの `errors.py` は作らない
- 条件の意味で型を選ぶ。エンドポイントの種類では決めない

| エラー型 | 使う条件 | `ErrorType` | HTTP | message |
|---|---|---|---|---|
| `ValidationError` | 入力や業務ルールに反する | `VALIDATION` | 400 | `message` |
| `ForbiddenError` | 対象はあるが権限がない | `FORBIDDEN` | 400 | `message` |
| `NotFoundError` | 対象が存在しない | `NOT_FOUND` | 400 | `message` |
| `FatalError` | 想定外のエラー | `INTERNAL` | 500 | `"Internal Server Error"` 固定 |
| `ConflictError` | 同じ集約に同時に書き込み、取り直しても保存できなかった | 今は無い。返すときに `CONFLICT` を足す | 400 | `message` |
| `HistoryCorruptedError` | 集約の履歴が壊れている | `INTERNAL` | 500 | `"Internal Server Error"` 固定 |

### エラー型の組み合わせ

- 複数のエラー型を返すときは、`errors.py` の別名を使う。`NotFoundError | FatalError` と直接書かない
- `FatalError` だけなら `Result[T, FatalError]` と書く
- 返すエラーが増減したら、合う別名に付け替える。忘れると adapter の `assert_never` で mypy が見つける

| 別名 | 中身 | 使う場面 |
|---|---|---|
| `FindError` | `NotFoundError \| FatalError` | 対象を探す |
| `AccessError` | `NotFoundError \| ForbiddenError \| FatalError` | 対象を探し、権限を確かめる |
| `InputError` | `NotFoundError \| ValidationError \| FatalError` | 対象を探し、入力を確かめる |
| `WriteError` | `NotFoundError \| ForbiddenError \| ValidationError \| FatalError` | 対象・権限・入力をすべて確かめて書き込む |
| `ValidateError` | `ValidationError \| FatalError` | 入力だけを確かめる |
| `HistoryError` | `HistoryCorruptedError \| FatalError` | 集約の履歴を読む |
| `AppendError` | `ConflictError \| FatalError` | 集約にイベントを追記する |
| `CommandError` | `ValidationError \| ConflictError \| HistoryCorruptedError \| FatalError` | コマンドを処理する |

### adapter

- エラーレスポンスは `adapter/inbound/common/schema.py` の `ErrorOut` で返す。`type` は必須
- 成功時に文言だけを返すときは `SuccessOut`。`message` は `"OK"`
- 未ログイン、つまり `auth_check` が `None` のときは `UNAUTHENTICATED` を返す
- HTTP ステータスは成功 200、エラー 400・500 だけ。201・204・401・403・404 は使わない。FE は `type` で出し分ける
- `response={...}` も `200`・`400: ErrorOut`・`500: ErrorOut` だけ。返すものが無いときは `200: None`・`return 200, None`
- `FatalError` 以外も返す usecase は、`match` + `assert_never` でエラー型ごとにステータスを決める。`isinstance` で分岐しない
- `Result[T, FatalError]` だけの usecase は `if ret.is_err: return 500, ...` でよい
- `case` はエラー型の表の上から順に並べ、最後を `case _: assert_never(...)`
- `message` は `match` の前で `message = update_ret.err_value.message` と取り出す。被るときは `error_message`
- BE にしか出ないメッセージは英語にする
- 画面に出るエラーの文言は日本語で書かず、FE の i18n のキーで返す: `"error.loginFailed"`
- 新しいキーは `frontend/src/lib/i18n/locales/{ja,en}/common.json` の `error` に足す
- `/api/` への POST・PUT・PATCH・DELETE は、`OriginCheckMiddleware` が `Origin` を確かめ、`CSRF_TRUSTED_ORIGINS` に無ければ 400 の `FORBIDDEN` を返す。FE の URL を変えたら `CSRF_TRUSTED_ORIGINS` も変える

```python
update_ret = update_video(user_id, ulid, dto, thumbnail)
if update_ret.is_err:
    message = update_ret.err_value.message
    match update_ret.err_value:
        case ValidationError():
            return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
        case ForbiddenError():
            return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
        case NotFoundError():
            return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
        case FatalError():
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
        case _:
            assert_never(update_ret.err_value)
```

## モデルの列を足すとき

- モデルを変えたら `makemigrations` で作ったマイグレーションを同じ PR に入れる。CI が `makemigrations --check` でモデルとのずれを止める。PR には `sqlmigrate` で出した SQL も書く。本番の変え方は [infrastructure.md](infrastructure.md) の「DB のスキーマの変更」
- `default` の決まりは [database.md](database.md) の「初期値」。足す PR では一時的に `default` を付けてよく、後の PR で消す
- 既存の行を埋める値は、SQL で `ADD COLUMN ... DEFAULT 'JPY'` のあとに `DROP DEFAULT` する
- enum を初期値にすると SQL が `'Currency.JPY'` になる。PR の SQL では `'JPY'` に直す

## テスト

- pytest を使う
- 書くのは決済など失敗できない所だけ: webhook・Stripe の署名の検証・決済のイベントの反映・退会時と垢バン時のサブスク解約・メンバーシップを閉じたときの解約・値段の変更の知らせと差し替え・止めた商品を売らないこと・広告の売上の分配・投稿者への送金の額・ライブを上限とプランと解像度で止めること
- `@pytest.mark.django_db` で DB につなぐ。実行は `uv run pytest`。CI でも実行する
- テスト用 DB は `--nomigrations` でモデルから作る。DB を作る権限のあるユーザーで実行する
- 共通の fixture は `tests/conftest.py`
  - `make_user`: User・UserProfile・UserMypage・UserCustom・UserNotification・UserPlan をまとめて作る
  - `fake_payment`: `PaymentInterface` を `tests/fakes.py` の `FakePayment` に差し替える
- `PaymentEventContent` と集約のイベントの形は、`tests/schema_compatibility/` に保存した JSON スキーマと比べて検査する
  - 過去のイベントを読めなくなる変更は落ちる: 項目の削除・型の変更・必須の項目の追加・enum の値の削除
  - 項目を足すときは初期値を付ける。形を変えたら `uv run python manage.py export_event_schema` で書き出す。読めなくなる変更は書き出さない
  - 保存したスキーマを手で直して検査を通さない

## リンターチェック

コードを書いたら `myus/` で実行する。

```bash
uv run mypy myus config tests
uv run ruff check myus config tests --extend-ignore I
```

- import の並べ替え `I` は除く。import は「インポート」に従う
- `# noqa` は書かない。外すときは例外を絞るか、`per-file-ignores` に書く
- 型・import・命名・例外・`print` などの書き方は ruff が、`match` の網羅と型の厳密さは mypy が検出する。ここには書かない。設定は `pyproject.toml`
