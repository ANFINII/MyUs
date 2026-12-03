# バックエンド開発ルール

[目次](index.html)

## 型ヒント

- Python 3.15 の型構文を使う: `list[str]`・`str | None`・`type` 文
- `Callable` は `collections.abc` から import する
- すべての関数・メソッドに型ヒントを付ける
- 変数は、型が暗黙に分かるなら注釈しない。外すと型チェックが通らないときだけ書く

```python
# よい例
ids = ids_ret.ok_value
q_list: list[Q] = []

# だめな例
ids: list[int] = ids_ret.ok_value
```

## 命名規則

| 対象 | 規則 | 例 |
|------|------|-----|
| 変数・関数 | snake_case | `user_name`・`get_user()` |
| クラス | PascalCase | `VideoConverter` |
| 定数 | UPPER_SNAKE_CASE | `MAX_FILE_SIZE` |
| プライベート | 先頭に `_` | `_internal_method()` |
| Django Model | 単数形 | `User`・`Video` |
| テーブル・列・インデックス | [database.md](database.md) の決まり | `created_at`・`is_published`・`ix_comment_parent` |
| 中身のわからない名前・標準ライブラリと同じ名前 | 使わない | `index.py`・`types` にしない |
| 複数のドメイン・ファイルで共通に使う部品 | `common.py` | `domain/media/common.py` の `FilterOption`・`SortOption`・`PageOption`、`adapter/outbound/db/common.py` の `get_save_new_ids`・`page_queryset`・`sort_ids`、`utils/functions/common.py` |

### `_data` の付く関数

`_data` は Data を扱う関数に付け、どの層の関数かは動詞で見分ける。

| 層 | 動詞 | injector | 例 |
|------|------|------|-----|
| adapter/outbound/db の `_convert.py` | Model → Data は `convert`、Data → Model は `marshal` | 使わない | `convert_data`・`marshal_data`。1つのファイルに複数あるときは `profile_data`・`marshal_profile_data` |
| usecase の補助の関数 | 取ってくるなら `get`、新しく作るなら `create`、保存・更新なら `save`、消すなら `delete` | 使う | `get_user_data`・`create_video_data`・`save_comment_data`・`delete_video_data`・`save_access_data` |
| usecase の入口 | `get`・`create`・`update`・`delete` など | 使う | `get_user`・`create_video`。`_data` を付けない |

- usecase の `convert.py` で injector を使う関数は、すべて `_data` で終える。Repository を取り出す関数を通して使うものも同じ
- Repository そのものを取り出す関数は `get_xxx_repository` とし、`_data` を付けない: `get_media_repository`・`get_payment_repository`・`get_ai_repository`
- Data 以外を変換する関数は `_data` を付けない: `convert_content`・`marshal_content`・`marshal_outbox`

### router のメソッド

`adapter/inbound` の `router.py` のメソッドは、レコードに何をするかの動詞で名付け、HTTP もそれに合わせる。並び順は [order.md](order.md) の「決まった並び」にある。

| していること | 動詞 | HTTP | 例 |
|------|------|------|-----|
| 作る | `create` | POST | `create`・`create_view`・`create_poll_vote` |
| 一覧を読む | `list` | GET | `list`・`list_me`・`list_personal`・`list_child` |
| 1件を読む | `get` | GET | `get`・`get_me`・`get_hires` |
| 書き換える | `update` | PUT | `update`・`update_hires`・`update_notification` |
| 消す | `delete` | DELETE | `delete`・`delete_hires`・`delete_notification` |
| 作る・書き換える・消すのどれになるかが、今の状態で決まる | `save` | POST | `save_follow`・`save_subscribe`・`save_like_media`・`save_reaction` |

- 自分のものは `_me` を付ける: `list_me`・`get_me`。公開のものが無ければ付けない
- 本人だけの API も公開の API と同じ class に置く。URL は `/media/video/me` のようにし、公開のものが無ければ `/me` を付けない。作成・更新・削除は公開と同じ URL に置く
- 広告の1件は `get`・`/advertise/{ulid}`、チャンネルの一覧は `list`・`/channel` にする
- 下のリソースは「動詞_名詞」にする: `get_hires`・`update_hires`・`create_poll_vote`
- 一覧を返すものを `get` にしない
- 名詞は単数にする。`list` が複数を表す: `list_follower`・`list_subscribe`・`list_child`。`list_followers` にしない
- HTTP の名前・`toggle`・`manage` は使わない
- 決済も上の動詞にする。解約は解約の予約を作る・消す `create_subscription_cancel`・`delete_subscription_cancel`、webhook は届いたイベントを記録する `create_webhook`
- 上の動詞に当てはまらないのは認証だけで、その操作の動詞を使う: `signup`・`login`・`logout`・`refresh`・`withdrawal`・`reset_password`
- 一覧の検索の条件は、引数に並べず `common/schema.py` の `SearchIn` を `Query[SearchIn]` で受ける: `def list(request: HttpRequest, input: Query[SearchIn])`
- ほかにもクエリが2つ以上あるときは、`XxxIn` を作って `Query[XxxIn]` で受ける: `AnalyticsIn`・`AdvertisePriceIn`

```python
# よい例
def update_notification(request: HttpRequest, input: NotificationIn): ...  # PUT
def save_like_media(request: HttpRequest, input: LikeMediaIn): ...  # POST

# だめな例
def post_notification_confirmed(request: HttpRequest, input: NotificationIn): ...
def toggle_like_media(request: HttpRequest, input: LikeMediaIn): ...
def get_followers(request: HttpRequest): ...  # 一覧なのに get
```

## インポート

- ファイルの先頭で行う。ローカルインポートと `TYPE_CHECKING` は使わない
  - `config/asgi.py` だけは例外。モデルを読み込む `websocket_urlpatterns` は、`get_asgi_application()` のあとに import する
- **`import X` 文は全て先頭にまとめる**。section に関係なく `from` より上に置く
  - 例: `import jwt` は `from dataclasses import replace` より上
- **`from X import Y` 文は section 順**: 標準ライブラリ → サードパーティ → Django → プロジェクト内の絶対パス → 同じ層の中の相対パス
  - 各 section の中は、モジュールのパスの名前順に並べる: `myus.adapter` → `myus.db` → `myus.domain` → `myus.injectors` → `myus.usecase` → `myus.utils`
- **同じ層の中の import は相対パスにする**: 層は `adapter/inbound`・`adapter/outbound`・`domain`・`usecase`・`injectors`・`utils`・`db`
  - 同じ層の中は `.`・`..` で書く。例: `usecase/media/main/video/core.py` から `from .convert import ...`・`from ...common import ...`・`from ....channel.core import ...`
  - 層をまたぐものは `myus.` から始まる絶対パスで書く。例: usecase から `from myus.domain.media.video.data import VideoData`
  - 相対パスは近いものから並べる: `.` → `..` → `...`。同じ深さの中は名前順
  - パッケージの外の `config/`・`tests/` からは絶対パスで書く
- **`from x import a, b, c` の中身は domain 順序を維持する**。alphabetical にしない
  - 例: `from myus.db.models.media import Video, Audio, Blog, Comic, Picture, Chat` は `MediaType` enum の定義順を保つ
- `as` は名前がぶつかるときだけ使う。周りが別名でも、ぶつからないならそのまま使う
  - 例: `from myus.domain.follow.interface import FilterOption as FollowFilterOption`
- **`ruff check --fix` を勝手に実行しない**: import の整理が要るときは手で直す

## 条件判定

- 空チェック: `len(items) == 0`。truthy 判定は使わない
- None 判定: `is None` / `is not None`
- ブール値: 直接評価する。`if enabled:`
- 存在チェック: `in` 演算子
- 型チェック: `isinstance()`

## return文

- 戻り値を変数として利用する場合: `return None` を明示
- ガード節・ループ脱出: `return` のみ
- 関数末尾: 戻り値を利用しない場合は省略

## 文字列

- f-string を使う。`.format()` や `%` は使わない
- ログでは f-string を使わず、キーワード引数で渡す。「ロギング」を見る

## リスト内包表記

- シンプルな変換のみ使用、複雑なら for 文

## enum変換

- 対応がずれうる変換は、`utils/functions/map.py` に `match-case` の関数を書き、最後を `case _: assert_never(...)` にする。値の範囲が違う・1対1でない・別の値に読み替えるものが当たる。例: `payment_status_rank`・`locale_path`
  - 残りをすべて同じ値にする変換は、`case _:` でその値を返してよい。例: `country_currency` は日本以外をドルにする
- 名前・値が同じ enum どうしの変換は、`AccessType(media_type.value)`・`NotificationType[type_no.name]` のようにそのまま変換してよい。`map.py` の `comment_type_no_map` も同じ書き方
- ISO で決まっているコードは、enum の値を ISO の書き方にする。国は ISO 3166-1 の `"JP"`、通貨は ISO 4217 の `"JPY"`、言語は ISO 639-1 の `"ja"`。頭だけ大文字にする `"Video"` の書き方は当てはめない

## 例外処理

- 素の `except:` や `except Exception:` でキャッチしない。想定する例外型を書く
- 広くキャッチするしかない所は、`log.error` でスタックトレースを残し、`pyproject.toml` の `per-file-ignores` で `BLE001` を外す
- HTTP ステータスとエラーレスポンスは adapter 層だけで返す。usecase・domain 層は `Result` で伝える。「エラーハンドリング（Result型）」を見る

## ロギング

- `print()` は使わず、`myus.utils.common.logger` の `log` を使う
- 値はキーワード引数で渡す: `log.info("created", user_id=123)`。キーワード引数の名前は自由につけてよい
- エラーのログには `exc=e` を渡す
- 本番は1行の JSON を標準出力にだけ出し、開発は色付きの文字列で出す。`logs/error.log` にエラーを書くのは開発だけ
  - JSON の項目は `timestamp`・`level`・`file`・`line`・`func`・`message` の順。例外は `exception`・`traceback`、キーワード引数は `data` にまとめる
- logger はファイル・行と、クラス名付きの関数名を出す。例: `VideoAPI.list`
- API の入口のログは `log.info("request", ...)` にし、文言に API の名前を書かない
- ログの文言は英語で書き、対象の名前を付けない。何の話かはキーワード引数で分かるようにする。i18n にしない
  - 例: `"create failed"`・`"send failed"` と `object_type=`・`object_id=`
  - 対象を外すと何の話か分からなくなるものは、`"token expired"` のように対象を残してよい
- 400 以上のレスポンスは、`config/middleware.py` の `ErrorResponseLogMiddleware` が `path`・`status`・`type` をログに出す
- Django 本体のログは、`config/settings/base.py` の `LOGGING` で ERROR 以上をコンソールに出す。Django 本体の `Bad Request` の警告は出さない。本番は `myus.utils.common.logger` の `JsonFormatter` で、`log` と同じ形の JSON にする

| レベル | 用途 |
|--------|------|
| `log.info()` | 処理の開始・完了、正常系ガード節 |
| `log.warning()` | 警告、軽度の異常系ガード節 |
| `log.error()` | エラー、危険度が高いガード節 |

- ガード節のメッセージは、`Video`・`コメント` のような対象の名前を付けずに決まった文言にそろえる。何の話かは `ulid=`・`media_type=` などのキーワード引数で分かるようにする
  - 見つからない: `"not found"`
  - 持ち主の `owner_id` が違う: `"owner mismatch"`
  - 書いた人の `author_id` が違う: `"author mismatch"`
  - まとめて取って、見つからないか持ち主が違う: `"not found or owner mismatch"`
- `not found` のレベルは、なぜ無いのかで分ける
  - URL などで見に来たら無かった。詳細・閲覧数・ユーザーの一覧など: `log.info`
  - 作成・更新・削除しようとした相手が無かった: `log.warning`
  - あるはずのものが無かった。ログイン中のユーザー、保存した直後のデータ、メッセージのチャットなど: `log.error`

## アーキテクチャ

domain の決まりは下の「ドメイン」にある。

### 層の責務

| 層 | 責務 | 依存してよいもの |
|------|------|------|
| domain/<ドメイン> | Data・Interface・ルールの `validation.py` | utils |
| domain/<ドメイン>/<集約> | Event Sourcing の集約。I/O を持たない関数 | Data, utils |
| usecase | ビジネスロジック、複数 repository の協調 | interface。injector 経由で取る |
| adapter/inbound | HTTP・WebSocket のリクエストとレスポンスの変換、認証チェック。ドメインごとに `adapter/inbound/<ドメイン>/` に `router.py`・`schema.py`・`convert.py` を持つ | usecase, DTO, domain の Data・`PageOption`・定数 |
| adapter/outbound/db | Repository の実装、DB アクセス | Django ORM, interface |
| adapter/outbound/payment | 決済会社の Interface の実装。Stripe は `stripe/` | interface, 外部の SDK |
| adapter/outbound/ai | AI の Interface の実装。`claude/`・`gemini/`・`openai/` | interface, 外部の SDK |
| utils | どの層からも使う汎用の関数・定数・enum | なし。domain・injector・usecase を import しない |

- adapter → usecase → interface の方向にのみ依存する
- usecase は Interface を injector から取る。adapter/outbound の実装を直接 import しない
- usecase 層から adapter 層の型を import しない。`HttpRequest` や schema の `XxxIn` など。入力は adapter で DTO に組み替えて受け取る
- usecase 層から Django のモデルや `authenticate` を直接使わない。`User.objects` などは、Repository の Interface のメソッドを通す
- JWT・メール・フロントの URL のように Django の設定やライブラリを使う処理は、`utils/functions` の関数にして usecase から呼ぶ: `decode_token`・`send_template_mail`・`create_frontend_url`
- domain に触れる補助の関数は `utils` に置かず、usecase の `convert.py` に置く
- usecase のディレクトリは、adapter/inbound のディレクトリとそろえる: 設定の画面の `adapter/inbound/setting/` は `usecase/setting/`、ログインとサインアップの `adapter/inbound/auth/` は `usecase/auth/` を呼ぶ
- usecase はドメインごとのディレクトリ `usecase/<ドメイン>/` にし、次の2つに分ける
  - `core.py`: adapter・コマンドから呼ぶ関数
  - `convert.py`: 補助の関数。`save_xxx_data`・`delete_xxx_data`、Repository を取り出す `get_media_repository`、ほかの usecase から使う `create_notification_data`・`save_access_data` など。補助の関数がなければ作らない
  - `convert.py` は同じディレクトリの `core.py` を import しない。`core.py` が `convert.py` を使う向きだけにする
  - ほかのドメインからも読むので、頭に `_` を付けない。`_convert.py` は、同じディレクトリの中だけで読む adapter/outbound のもの
  - adapter からも呼ぶ関数は、ほかの usecase から使っていても `core.py` に置く: `get_user_data`・`get_channel_data`・`get_search_tag_data`。adapter から呼ばないものだけを `convert.py` に置く: `get_author_data`・`get_author_map_data`
  - 管理画面から呼ぶ本人だけの関数も、公開の関数と同じ `core.py`・`convert.py` に置く
  - いくつかで使う補助の関数は `usecase/media/common.py`・`usecase/payment/common.py` に置く
- 大きい `media/`・`payment/` は、種類やすることごとのディレクトリに分ける: `usecase/media/main/video/`・`usecase/payment/subscription/`
- `media/` の下は次のように分ける。adapter/inbound も同じにする

| ディレクトリ | 置くもの |
|------|------|
| `media/` の直下 | ホーム・閲覧・閲覧数 |
| `media/main/` | 作品そのものの6種類。種類をまたぐ型は `adapter/inbound/media/main/schema.py` |
| `media/metadata/` | 作品に付ける情報。カテゴリー・ハッシュタグ・親作品と派生作品 |
| `media/interaction/` | 作品をきっかけにしたやりとり。コメント・メッセージ |
| `media/collection/` | 作品を集めるもの。シリーズ・プレイリスト・後で見る |

- 投稿者の集計にだけ書く視聴時間は `media/` ではなく `analytics/` に置く

### Repository層

- 入出力は Data にする。Django ORM のモデルを返さない
- `get_ids` は `page_queryset` でページを切り、`values_list("id", flat=True)` で ID だけを返す
- `bulk_get` は `sort_ids` で、受け取った `ids` の順に並べ直して返す
- `bulk_get`・`bulk_save` は、空の list を受けたら DB を読まずに `Result.ok([])` を返す

### Converterパターン

- 変換の関数は `convert.py` に置く。名前は「`_data` の付く関数」の表にある
- 並び順は、`convert` 系 → `marshal` 系 → それ以外
  - `convert` 系は Model → Data の `convert_data`・`xxx_data`・`convert_content`、`marshal` 系は Data → Model、それ以外は `get_media_model`・`get_through_model` など

### bulk操作

- `bulk_save` は `myus/adapter/outbound/db/common.py` の `get_save_new_ids` で保存する
  - id が未設定の `pk is None` の行は `save(force_insert=True)` で INSERT し、ID は DB の自動採番にする。既存の行は `bulk_create(update_conflicts=True)` で upsert する
  - 新しく振られた ID を返す。INSERT と upsert は `get_save_new_ids` の中で `transaction.atomic()` に入る
  - 関連テーブルなどと一緒に保存するときは、`get_save_new_ids` と関連テーブルの保存を `transaction.atomic()` で包む
- upsert の `update_fields` の `XXX_FIELDS`
  - 閲覧数・件数などのカウンタは入れない。カウンタは `save_view_count` の `F("view_count") + 1` や `save_subscriber_count` のような専用のメソッドで、その項目だけを `QuerySet.update()` で書く
  - `updated_at` の `auto_now=True` の列は入れる
- ID を事前に採番しない。`ALTER TABLE ... AUTO_INCREMENT` を使わない

```python
models = [marshal_data(o) for o in objs]
new_ids = get_save_new_ids(models, FOLLOW_FIELDS)

return Result.ok(new_ids)
```

### モデルの列を足すとき

- マイグレーションは Git の管理外なので、PR には `sqlmigrate` で出した SQL を必ず書く。公開する前でも本番の DB は空にせず SQL で変える。流し方は [infrastructure.md](infrastructure.md) の「DB のスキーマの変更」にある
- `default` の決まりは [database.md](database.md) の「初期値」にある。作る人が決める列でも、足す PR では一時的に `default` を付けてよく、後の PR で消す
- 既存の行を埋める値は、SQL で `ADD COLUMN ... DEFAULT 'JPY'` のあとに `DROP DEFAULT` する
- `default=Currency.JPY` のように enum を初期値にすると、`sqlmigrate` の SQL では `'Currency.JPY'` になる。PR の SQL では値の `'JPY'` に直す

## ドメイン

`myus/myus/domain/` の決まり。domain はドメインごとのディレクトリに、Data・Interface・ルール・集約を置く。ほかの層には依存せず、I/O を持たない。

### ファイルの置き方

| ファイル | 置くもの |
|---|---|
| `domain/<ドメイン>/data.py` | Data |
| `domain/<ドメイン>/interface.py` | Repository の Interface と、検索の条件 `FilterOption`・`SortOption`・`PageOption`・`SortType` |
| `domain/<ドメイン>/validation.py` | 保存する前に確かめるルール `validate` と、ルールに使う定数 |
| `domain/<ドメイン>/<集約>/` | Event Sourcing の集約。下の「集約」を見る |
| `domain/media/common.py` | メディアに共通の検索の条件と定数。`MEDIA_PAGE_SIZE`・`MEDIA_TITLE_MAX` など |
| `domain/payment/plan.py` | 料金プラン。テーブルではなくコードの定数で持つ |
| `domain/advertise/price.py` | 全体広告の料金。テーブルではなくコードの定数で持つ |

- ドメインの中を分けるときは、`domain/payment/customer/`・`domain/message/poll/` のように入れ子にし、同じファイルの置き方にする
- `validation.py` は、確かめるルールがないドメインには作らない
- 外部サービスとやりとりする実装は domain に置かず、`adapter/outbound/<外の相手>/` に置く。domain には Interface と、やりとりする Data だけを置く。決済は `domain/payment/provider/` の Interface を `adapter/outbound/payment/stripe/` が、AI は `domain/ai/` の Interface を `adapter/outbound/ai/` が実装する
- DB に触れない処理、たとえばキャッシュには Interface を作らず、`utils/functions` の関数にする

### import

- domain は Data・ほかのドメインの Data と定数・`utils` だけを import する。usecase・adapter・injector・Django を import しない
- domain の中は、ほかのドメインも相対パスにする。`utils` は `myus.` から始まる絶対パスにする

### Data

- `@dataclass(frozen=True, slots=True)` にし、名前は `Data` で終える。入力や結果の型も `SellerOnboardData`・`CheckoutCreatedData` のように `Data` で終える。`Data` を付けないのは、`db/models/` の Django のモデルだけ
- フィールドに初期値を付けない
- フィールドの並びは [order.md](order.md) の「型の項目」に従う
- メソッドを持たない。ルールは `validation.py` に、判断は集約の `decide.py` に書く

### Interface

雛形は `domain/search_tag/interface.py`。新しく足すときも、今ある Interface と同じ名前・引数・戻り値にそろえ、独自の形を作らない。

| メソッド | 決まり |
|---|---|
| `get_ids(filter, sort, page)` | 必ず置く。条件に合う ID を返す |
| `bulk_get(ids)` | 必ず置く。ID の順に Data を返す |
| `bulk_save(objs)` | usecase で要るときだけ足す。保存する前に `validate` を呼ぶ |
| `bulk_delete(ids)` | usecase で要るときだけ足す |
| `count(filter)` | usecase で要るときだけ足す |

- 戻り値は `Result[T, FatalError]`。例外を投げない
- 使わないメソッドは足さない。いったん足したメソッドは、使わなくなっても消さない
- 条件で消す・取る専用のメソッド、たとえば `delete(type_no, object_id)` は作らない。`FilterOption` に条件を足し、`get_ids` で ID を取ってから `bulk_delete`・`bulk_get` する
- 今あるメソッドの組み合わせで足りるなら、新しいメソッドを足さない。足す前に確かめる
- `_` で始まる private メソッドを Interface に書かない
- `PageOption` の `limit` と `offset` の初期値は0で、上限なし。件数の上限がドメインで決まっているものだけ、その値にする。`search_tag` は `SEARCH_TAG_MAX_COUNT`、メディアは `MEDIA_PAGE_SIZE`

雛形と違う形を認めるのは、次の場合だけ。新しく足すときも、同じ種類の今ある形に合わせる。

- `bulk_save` で表せない更新：加算・切り替え・既読など。`save_view_count`・`save_subscriber_count`・`save_follow_count`・`media_like`・`comment_like`、通知の `delete_by_user`・`confirm`
- 一覧に付ける判定：`is_liked`・`get_liked_ids`
- 認証：`UserInterface.authenticate`
- メディアの `SortOption`・`FilterOption`：スコア順で登録しているチャンネルの投稿を上げる `user_id`、詳細ページで今のメディアを外す `exclude_id`
- 広告の検索の条件：`domain/advertise/interface.py` に広告用を置く。`SortType` は `ID`・`CREATED_AT` だけで、`FilterOption` に広告の種類の `advertise_type` を持つ
- ハッシュタグの `bulk_save(media_type, media_id, objs)`：メディアへの紐づけの保存
- 外部サービスの窓口 `PaymentInterface`・`AiInterface`：`get_ids`・`bulk_get` を持たない

### ルール

ルールは DB に不正なデータを入れないためのもので、画面向けにしない。画面に出すエラーは FE で扱う。

ルールは `validation.py` の `validate` に書き、repository の `bulk_save` が保存する前に必ず呼ぶ。usecase は `validate` を呼ばない。

- 名前は `validate`。1つのファイルに複数あるときは `validate_xxx` にする
- 引数は保存する Data、戻り値は `Result[None, ValidationError]`
- ルールに使う定数は同じ `validation.py` に置く。メディアに共通のものは `domain/media/common.py` に置く
- エラーのキーは、`error.titleLength`・`error.pageRequired` のようにドメインで分けず共通にする。判定と食い違う名前にしない。たとえば0を許す判定に「正の値」を思わせる名前を付けない
- 確かめるのは書き込みだけ。DB から読むとき、つまり adapter の `convert_data` では確かめない
- `bulk_save` で止まったときは `FatalError` で返す
- 保存する前の値や今の日時が要るルールは、`validate` とは別の関数にして引数で受け取り、usecase から呼ぶ。今の日時は usecase が `timezone.localtime()` で渡す。メディアに共通のものは `domain/media/validation.py` に置く。公開日時の `validate_published_at`・`update_published_at` など
- adapter の schema の `Field(max_length=...)` は、入力の形を確かめるものとして残してよい

#### 漫画の例

`domain/media/comic/validation.py`

```python
from myus.utils.common.result import Result, ValidationError
from .data import ComicData
from ..common import MEDIA_TITLE_MAX


def validate(obj: ComicData) -> Result[None, ValidationError]:
    if len(obj.title) > MEDIA_TITLE_MAX:
        return Result.err(ValidationError("error.titleLength"))

    if len(obj.pages) == 0:
        return Result.err(ValidationError("error.pageRequired"))

    if not 0 <= obj.free_pages < len(obj.pages):
        return Result.err(ValidationError("error.freePagesRange"))

    return Result.ok(None)
```

`adapter/outbound/db/media/comic/repository.py`

```python
@Result.shield_exception()
def bulk_save(self, objs: list[ComicData]) -> Result[list[int], FatalError]:
    if len(objs) == 0:
        return Result.ok([])

    errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
    if len(errors) > 0:
        return Result.err(FatalError(f"Invalid Data: {errors}"))
    ...
```

`ComicData(...)` や `replace(...)` で直接作っても、保存するときに止まる。

#### 数・重複のルール

検索タグの20個までのように、保存する Data をまとめて見ないと決まらないルールだけは、`validate` が list を受け取る。`bulk_save` では1回だけ呼び、書き方は漫画と同じ `errors` の形にそろえる。

`domain/search_tag/validation.py`

```python
SEARCH_TAG_MAX_COUNT = 20


def validate(objs: list[SearchTagData]) -> Result[None, ValidationError]:
    if len(objs) > SEARCH_TAG_MAX_COUNT:
        return Result.err(ValidationError("error.searchTagLimit"))

    return Result.ok(None)
```

`adapter/outbound/db/search_tag/repository.py`

```python
errors = [ret.err_value.message for ret in [validate(objs)] if ret.is_err]
if len(errors) > 0:
    return Result.err(FatalError(f"Invalid Data: {errors}"))
```

- `bulk_save` に渡す list が、ルールの対象をすべて含んでいるときだけ使える。検索タグは、`update_search_tags` が作者の検索タグをすべて渡している
- Data 1つのルールもあるときは、list を受け取る方を `validate_xxx` にする。ハッシュタグは、名前の `validate(obj)` と、1つのメディアに20個までの `validate_count(objs)` に分けている

#### DB を見ないと決まらないルール

NG ワードを含まない、同じものがまだない、のように DB を読まないと確かめられないルールも、ルールを持つのは domain にする。

| 分けるもの | 置く場所 |
|---|---|
| ルール。何を満たせば通るかと、だめなときのエラー | `domain/<ドメイン>/validation.py` |
| DB を読む処理 | usecase の `convert.py` の `get_xxx_data` と、その先の repository |
| 読んだ値を渡してルールを呼ぶ段取り | usecase の `core.py` |

- `validation.py` は I/O を持たないまま、DB を読んだ結果を引数で受け取って確かめる
- usecase は値を読んで渡すだけで、判定やエラーのキーを書かない
- リクエストにある参照先、たとえばカテゴリやチャンネルの ulid が見つからないのはルールではない。探す関数 `get_xxx_data` で扱う。カテゴリは FE が必ず選ばせるので、`get_category_data` は見つからなければ `FatalError` を返す
- `subscribe` の `UniqueConstraint` のような DB の制約は、ルールをすり抜けたときの最後の守りとして残す。`IntegrityError` を adapter で `ValidationError` に変えて返す形にはしない

まだこの形になっていないもの：ハッシュタグの NG ワードは、今も `usecase/media/metadata/hashtag/convert.py` の `has_ng_word` が確かめている。この形にするなら、`domain/hashtag/validation.py` の `validate_ng_word(name, ng_words)` に移す。だめな名前はエラーにせず読み飛ばす今の動きは変えない。

#### プランで決まるルール

1時間以上のハイレゾは Premium 以上のように、ユーザーのプランで決まるルールは `validate` に入れない。境の値は domain の定数にし、usecase がプランを読んで確かめる。

- 境の値：`domain/media/audio/validation.py` の `HIRES_LONG_SECONDS`
- プランの項目：`domain/payment/plan.py` の `Plan.is_long_hires`
- 確かめる所：`usecase/media/main/audio/core.py` の `update_hires`

ブログ・画像・有料チャットの値段も同じ形にする。Standard で付けられる上限より高い値段は、Premium 以上だけが付けられる。

- 境の値：`domain/payment/product/validation.py` の `standard_price_max`。`price_range` は Premium 以上で付けられる全体の範囲を返す
- プランの項目：`domain/payment/plan.py` の `Plan.is_high_price`
- 確かめる所：`usecase/media/main/blog/core.py` の `create_blog`、`usecase/media/main/blog/core.py` の `update_blog`、`usecase/media/main/chat/core.py` の `update_chat`

#### Data を作るときに確かめない

`__post_init__` やファクトリで、Data を作るときに確かめない。`PositiveMoney` のように、正しくない値を型で表せなくする形も使わない。

```python
# よい例
obj = replace(comic, free_pages=free_pages)

# だめな例
@dataclass(frozen=True, slots=True)
class ComicData:
    ...
    def __post_init__(self) -> None:
        if len(self.pages) == 0:
            raise ValueError("error.pageRequired")
```

### 集約

Event Sourcing の集約は、`domain/<ドメイン>/<集約>/` に置く。どれも I/O を持たない関数にする。今は `domain/payment/subscription/`・`domain/payment/transaction/`・`domain/payment/payout/`・`domain/payment/ledger/` の4つ。

| ファイル | 置くもの |
|---|---|
| `state.py` | 状態の型。状態ごとに型を分ける。サブスクリプションは `IncompleteSubscription`・`ActiveSubscription`・`PastDueSubscription`・`EndedSubscription`、取引は `CapturedTransaction`・`RefundedTransaction`、入金は `OpenPayout`・`ClosedPayout`、帳簿は `OpenLedger`・`ClosedLedger` |
| `event.py` | イベントの型 |
| `decide.py` | 今の状態と入力から、起こすイベントを決める。遷移してよいかもここで決める |
| `apply.py` | 状態にイベントを当てて次の状態を作る `apply` と、履歴から状態を作り直す `replay` |

- `aggregate/aggregate.py` のような1つのファイルや、いろいろな型を混ぜた `data.py` にしない
- 値のルールは `validate`、状態遷移のルールは `decide.py` に置く。`validate` で状態遷移を確かめない

| ルール | 置く場所 |
|---|---|
| 値のルール。長さ・範囲・必須など | `validation.py` の `validate` |
| 状態遷移のルール。終わった状態からは遷移できない、など | 集約の `decide.py` |

- 集約の状態から画面が読むテーブルを作る Projector は、usecase の `project_<集約>_data` に置く。反映した seq は `es_projection_progress` に、同じトランザクションで保存する。帳簿のようにイベントが多い集約は、状態でなく、まだ反映していないイベントを読んで作る

## 型定義

### usecase の入出力: dataclass（`usecase/<ドメイン>/dto.py`）
- `@dataclass(frozen=True, slots=True)`
- サフィックス: `DTO`
- 入力は `XxxDTO` にする: `SignupDTO`・`UserProfileDTO`・`SearchTagDTO`。項目は schema の `XxxIn` と同じ名前にする
- 作成と更新で項目が違い、両方の入力があるときだけ `XxxCreateDTO`・`XxxUpdateDTO` に分ける: `VideoCreateDTO`・`VideoUpdateDTO`・`AdvertiseCreateDTO`・`AdvertiseUpdateDTO`。作成と更新で項目が同じなら1つの `XxxDTO` にする: `ChannelDTO`
- `XxxDTO` が既に出力などに使われているときは、`XxxCreateDTO` のように付けて分ける。`CommentDTO` があるので `CommentCreateDTO`
- usecase は schema の `XxxIn` を受け取らない。adapter で `dto = VideoCreateDTO(**input.model_dump())` と組み替えて渡す
- 項目が1つだけなら、DTO を作らず値で渡す

### アダプター（API）: Pydantic BaseModel
- 置き場所: `adapter/inbound/<ドメイン>/schema.py`。router と同じディレクトリに置き、router の無い型は使う router の `schema.py` に入れる。adapter/inbound だけが使い、usecase からは import しない
- schema から出力を作る関数は、返す型のドメインの `convert.py` に置く: `convert_author` は `user/convert.py`
- サフィックス: 入力 `In`、出力 `Out`
- 作成と更新で項目が違うときは `XxxCreateIn`・`XxxUpdateIn` に分ける: `VideoCreateIn`・`VideoUpdateIn`・`CommentCreateIn`・`CommentUpdateIn`。項目が同じか、片方しかないときは1つの `XxxIn` にする: `ChannelIn`・`MediaHashtagsIn`
- 語幹は DTO と同じにする: `VideoCreateIn` と `VideoCreateDTO`。片方しかなくても、DTO が `XxxCreateDTO` なら合わせる: `MessagePollCreateIn` と `MessagePollCreateDTO`

```python
# よい例
class VideoCreateIn(BaseModel): ...
class VideoUpdateIn(BaseModel): ...

# だめな例: 作成だけ Create を付けない
class VideoIn(BaseModel): ...
class VideoUpdateIn(BaseModel): ...
```

## エラーハンドリング（Result型）

### Repository・usecase
- Interface・Repository・usecase は `Result[T, E]` を返す: `from myus.utils.common.result import FatalError, NotFoundError, Result`
- 公開メソッド・usecase 関数には `@Result.shield_exception()` を付け、想定外の例外を `FatalError` に変える
- Result を受けたらその場で `is_err` を確かめ、Err ならそのまま返す
- 受け取る変数名: 関数内で受ける Result が1つなら `ret`、複数なら `ids_ret`・`follows_ret` のように `<名前>_ret`
- `injector.get` で取る Repository の変数名: その関数のメインのリソースの Repository は `repo`、ほかにも Repository を使うときは `category_repo`・`user_repo` のように `<名前>_repo`
  - 例: `create_video_data` は動画の `repo` と `category_repo`、`save_follow_data` はフォローの `repo` と `user_repo`
  - 外部サービスの `PaymentInterface` も同じ。メインなら `repo`、ほかにメインがあれば `payment_repo`
- `ok_value` は直接使わず、`ids = ids_ret.ok_value` のように1行で変数に取り出してから使う
- 複数の書き込みを1つのトランザクションにまとめるときは、書き込みを `Result` を返す関数に切り出し、`myus/utils/functions/transaction.py` の `atomic_result` に渡す。関数が Err を返すか例外が出ると、ロールバックする
  - 切り出す関数は、作成なら `create_xxx_data`、保存なら `save_xxx_data`、削除なら `delete_xxx_data` と名付け、`@Result.shield_exception()` を付ける。頭に `_` は付けない。置き場所は、似た関数があればその隣、無ければファイルの末尾にまとめる
  - usecase で `with transaction.atomic():` と `transaction.set_rollback(True)` は使わない。`set_rollback` は ruff の `TID251` で禁止している

```python
save_ret = atomic_result(lambda: save_follow_data(follower, followee, follow, is_follow))
if save_ret.is_err:
    return Result.err(save_ret.err_value)
```

```python
@Result.shield_exception()
def is_followed(follower_id: int, followee_id: int) -> Result[bool, FatalError]:
    repo = injector.get(FollowInterface)
    ids_ret = repo.get_ids(FollowFilterOption(follower_id=follower_id, followee_id=followee_id), FollowSortOption(), FollowPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(False)
    ...
```

### エラー型
- エラー型は `myus/utils/common/result/errors.py` の共通型を使う。usecase ごとの `errors.py` は作らない
- 条件の意味で型を選ぶ。エンドポイントの種類では決めない
- エラー型に `@final` は付けない

| エラー型 | 使う条件 | `type`（`ErrorType`） | HTTPステータス | message |
|---|---|---|---|---|
| `ValidationError` | 入力や業務ルールに反する（上限超過・ファイル形式など） | `VALIDATION` | 400 | `message` |
| `ForbiddenError` | 対象はあるが操作する権限がない（持ち主ではないなど） | `FORBIDDEN` | 400 | `message` |
| `NotFoundError` | 対象が存在しない（`is None`・`len(ids) == 0`） | `NOT_FOUND` | 400 | `message` |
| `FatalError` | 想定外のエラー（DB・外部 API の例外など） | `INTERNAL` | 500 | `"Internal Server Error"` 固定 |
| `ConflictError` | 同じ集約に同時に書き込み、取り直しても保存できなかった（イベントストア） | 今は無い。adapter で返すときに `CONFLICT` を足す | 400 | `message` |
| `HistoryCorruptedError` | 集約の履歴が壊れている（`seq` の抜け・未登録の種類・読めない中身） | `INTERNAL` | 500 | `"Internal Server Error"` 固定 |

### エラー型の組み合わせ
- 複数のエラー型を返すときは、`NotFoundError | FatalError` のように直接書かず、`errors.py` の別名を使う
- `FatalError` だけのときは `Result[T, FatalError]` のまま書く
- 返すエラーが増減したら、合う別名に付け替える。付け替え忘れは adapter の `assert_never` で mypy が見つける

| 別名 | 中身 | 使う場面 |
|---|---|---|
| `FindError` | `NotFoundError \| FatalError` | 対象を探す（見つからないことがある） |
| `AccessError` | `NotFoundError \| ForbiddenError \| FatalError` | 対象を探し、権限を確かめる |
| `InputError` | `NotFoundError \| ValidationError \| FatalError` | 対象を探し、入力を確かめる |
| `WriteError` | `NotFoundError \| ForbiddenError \| ValidationError \| FatalError` | 対象・権限・入力をすべて確かめて書き込む |
| `ValidateError` | `ValidationError \| FatalError` | 入力だけを確かめる |
| `HistoryError` | `HistoryCorruptedError \| FatalError` | 集約の履歴を読む |
| `AppendError` | `ConflictError \| FatalError` | 集約にイベントを追記する |
| `CommandError` | `ValidationError \| ConflictError \| HistoryCorruptedError \| FatalError` | コマンドを処理する（取得 → 判断 → 保存） |

```python
@Result.shield_exception()
def create_video(user_id: int, input: VideoCreateDTO, image: UploadedFile) -> Result[MediaCreateDTO, WriteError]:
    ...
```

### adapter
- エラーレスポンスは `myus/adapter/inbound/common/schema.py` の `ErrorOut` で返す。`type` と `message` を持ち、`type` は必須
- 成功時に文言だけを返すときは `ErrorOut` ではなく `SuccessOut` を使う。FE は `message` を画面に出さないので、`message` は `"OK"` にする
- 未ログイン、つまり `myus/adapter/inbound/auth/router.py` の `auth_check` の結果が `None` のときは `UNAUTHENTICATED` を返す
- HTTP ステータスは成功が 200、エラーが 400 / 500 だけを使う。201・204・401・403・404 は使わない。FE はステータスではなく `type` で出し分ける
- `response={...}` も `200`・`400: ErrorOut`・`500: ErrorOut` だけを書く
- 成功で返すものが無いときは `200: None`・`return 200, None` にする
- `FatalError` 以外のエラー型も返す usecase は、`match` + `assert_never` でエラー型ごとにステータスを決める。`isinstance` で分岐しない
- `Result[T, FatalError]` だけを返す usecase は `if ret.is_err: return 500, ...` のままでよい
- `case` はエラー型の表の上から順に並べ、最後を `case _: assert_never(...)` にする
- エラー型の `message` は `match` の前で `message = update_ret.err_value.message` と変数に取り出し、`ErrorOut(..., message=message)` で渡す。`message` がほかの変数と被るときは `error_message` にする
- BE にしか出ないメッセージは英語にする。500 など
- 画面に出るエラーの文言は、日本語で書かずに FE の i18n のキーで返す: `"error.loginFailed"` など。`ErrorOut` の `message` も、エラー型の `message` も同じ
- 新しいキーを使うときは、FE の `frontend/src/lib/i18n/locales/{ja,en}/common.json` の `error` に同じキーを足す
- `/api/` への POST・PUT・PATCH・DELETE は、`config/middleware.py` の `OriginCheckMiddleware` が `Origin` ヘッダーを確かめ、`CSRF_TRUSTED_ORIGINS` に無いときは 400 の `FORBIDDEN` を返す。`Origin` が無いサーバー間の通信は通す。FE の URL を変えたら `CSRF_TRUSTED_ORIGINS` も変える

```python
update_ret = update_video(user_id, ulid, dto, image)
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

## パフォーマンス

- `select_related()` / `prefetch_related()` で N+1 を避ける
- 要る列だけを取るときは `only()` を使う
- QuerySet は遅延評価されるので、評価するタイミングに気を付ける

## テスト

- pytest を使う。Django の TestCase は使わない
- 今は決済など絶対に失敗できない所だけテストを書く: webhook・Stripe の署名の検証・退会時のサブスク解約・決済のイベントの反映
- `@pytest.mark.django_db` で DB につなぐ
- 実行: `uv run pytest`。対象は `tests/` で、CI でも実行する
- テスト用 DB は `--nomigrations` でモデルから直接作る。DB を作る権限のあるユーザーで実行する
- 共通の fixture は `tests/conftest.py`
  - `make_user`: User・UserProfile・UserMypage・UserCustom・UserNotification・UserPlan をまとめて作る
  - `fake_payment`: `PaymentInterface` を `tests/fakes.py` の `FakePayment` に差し替える。Stripe を呼ばず、テストごとに元に戻る
- `PaymentEvent` の `content` の `PaymentEventContent` と、集約のイベントの `SUBSCRIPTION_EVENT_CLASSES` などの形は、`tests/schema_compatibility/payment_event/*.json`・`es_event/*.json` に保存した JSON スキーマと比べて検査する。テストは `test_schema_compatibility.py`、比べる処理は `myus/utils/functions/schema_compatibility.py`、確かめるイベントの一覧は `export_event_schema` の `event_schemas`
  - 過去のイベントを読めなくなる変更はテストが落ちる: 項目の削除・型の変更・必須の項目の追加・enum の値の削除
  - 項目を足すときは初期値を付ける。形を変えたら `uv run python manage.py export_event_schema` でスキーマを書き出す。読めなくなる変更は書き出さない
  - 保存したスキーマを手で直して検査を通さない

## リンターチェック（必須）

コードを書いた後、`myus/` で必ず実行:

```bash
uv run mypy myus config tests
uv run ruff check myus config tests --extend-ignore I
```

- ruff の `I` の import の並べ替えは除く。import は上の「インポート」に従う
- lint の抑制コメント `# noqa` は書かない。外すときは例外を絞るか、`pyproject.toml` の `per-file-ignores` に書く
