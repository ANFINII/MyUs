# 並び順の決まり

- 名前の a〜z の順にしない。項目や定義を足すときも末尾に足さず、決まりの位置に入れる
- import は除く。BE は [backend.md](backend.md) の「インポート」、FE は [frontend.md](frontend.md) の「インポート」に従う
- 文言のキー・エラー・関数・docs の箇条など、時間の流れがあるものは起きる順に並べる
- 同じ型・同じ意味のものは近くにまとめる

## エラーの文言

- `common.json` の `error` は、まとまりごとに並べる
- まとまりの順：共通の `forbidden`・`createFailed` など → [ubiquitous.md](ubiquitous.md) の章の順。ユーザー → 作品とメディア → まとめる → つながる → 数 → お金 → 広告
- まとまりの中は起きる順。見つからない → プラン → 入力 → 状態 → 失敗
- 新しいキーは、そのまとまりの中の起きる順の位置に入れる。ほかのまとまりの途中に入れない

## 型の項目

- 対象：Data・DTO・In・Out・FE の型の項目、作るときの引数、`const { title, content } = data` の取り出し、関数の引数。FE のコンポーネントの Props は対象外
- 対応するモデルがある型は、モデルの列の並びを一番の基準にする
- 関数の引数で絞り込みに使う ID のリストは、ID の後ろに置く: `get_videos(id, owner_id, channel_id, user_id, media_ids, type, search, sort, limit, offset)`
- FE の `api/schema` の型は、BE の同じ名前の In・Out と同じ並びにし、画面から送るファイル `thumbnail?: File` などは一番下に置く
- それ以外は次の順にする

1. ID: `id` → `ulid` → つながりの ID。`author_id`・`parent_id`・`object_id` など。種類と ID の組は離さず、種類を ID のすぐ前に置く: `object_type`・`object_id`、`aggregate_type`・`aggregate_id`、`type`・`type_id`、`type`・`object_id`、`type_name`・`object_ulid`。空文字の `parent_ulid` のような空になりうる ID は、API の入力の型でだけ、空にならない ID の後ろに置く。入力の型は In と、それを受ける DTO。Data はモデルと同じく外部キーの位置に置く。作品を指す `media_type`・`ulid` も組にする。シリーズの `media_type` のように、入れる作品の種類を表すものは組にしない
2. 値: 意味の近いものを並べる。区分・数・本文・金額などで、`MoneyData` も値として扱う
3. 状態と日時: 公開の状態と公開日時 `is_published`・`published_at`、掲載の状態と期間 `is_published`・`ends_on` など。`None` になりうる日時 `deleted_at` もここ。`None` になりうる値 `ai_provider` と、生年月日 `born_on` のような日付の値は、値に置く。状態と日時の中は、真偽値 → 日付 → `None` になりうる日付の順にする。真偽値どうしは Data と同じ並び、つまりモデルの列の並びにする
4. `created_at` → `updated_at`
5. オブジェクトとリスト。`list[int]` のような値のリストもここ
6. `None` になりうるオブジェクト

```python
class ChatData:
    id: int
    ulid: str
    title: str
    content: str
    view_count: int
    like_count: int
    is_published: bool
    published_at: datetime
    created_at: datetime
    updated_at: datetime
    channel: ChannelData
    category: CategoryData
    hashtags: list[HashtagData]

class CommentData:
    id: int
    ulid: str
    author_id: int
    parent_id: int | None
    object_id: int
    text: str
    like_count: int
    deleted_at: datetime | None
    created_at: datetime
    updated_at: datetime
```

## モデルの列

ID → 関係 → 値 → 数 → ManyToMany → 状態 → 日時 → `created_at`・`updated_at` の順にする。`created_at`・`updated_at` は必ず一番最後に置く。`=` の位置はそろえ、名前の長さが変わったら同じクラスの列を全部そろえ直す。

- 関係: 外部キーと、`transaction_id`・`type_no` と `object_id` のように別のテーブルを指す列
- 値: 文字・文章・ファイル・種類・`status`・通貨など、選ぶ値を含む
- 数: 金額・回数・数・順番。通貨と金額のように組になる値は離さない
- 状態: `is_` で始まる真偽値
- JSON や一覧の値は、状態の後ろ、日時の前に置く
- メディアの6つのモデルは、共通の列をどれも同じ並びにする: `id`・`ulid`・`channel`・`category`・`title`・`content` → メディアごとの列 → `view_count`・`is_limited`・`is_published`・`published_at`・`created_at`・`updated_at`。メディアごとの列は `content` の後ろにまとめ、共通の列の間には入れない。その中は値 → 状態 → 日付の順にする: 動画は `type`・`thumbnail`・`video`・`convert`・`encode_status`、チャットは `ends_on`・`sale_ends_on`
- 種類と ID の組は離さず、種類を ID のすぐ前に置く: `object_type`・`object_id`、`event_type`・`event_id`。外の ID の `external_id` は関係に置く
- 日時の中は、日付 → `None` になりうる日付の順にする: `published_at`・`ends_on`

```python
class PaymentEvent(models.Model):
    id           = models.BigAutoField(primary_key=True)
    event_type   = models.CharField(max_length=30, choices=WEBHOOK_EVENT_TYPE_CHOICES)
    event_id     = models.CharField(max_length=255)
    external_id  = models.CharField(max_length=255)
    provider     = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    payload      = models.TextField(blank=True)
    content      = models.TextField(blank=True)
    last_error   = models.TextField(blank=True)
    attempts     = models.PositiveIntegerField(default=0)
    occurred_at  = models.DateTimeField()
    processed_at = models.DateTimeField(default=DATETIME_MIN)
    created_at   = models.DateTimeField(auto_now_add=True)
```

## 決まった並び

- ユーザーのモデル: `User` → `UserProfile` → `UserMypage` → `UserCustom` → `UserAi` → `UserNotification` → `UserPlan`
- メディア: `MediaType` の定義の順。`Video` → `Audio` → `Blog` → `Comic` → `Picture` → `Chat`
- 定義: 汎用のもの → 一覧 → 詳細。`lib/query/options.ts` などでは `user` を先頭に置く
- 変換の関数: `convert` 系 → `marshal` 系 → それ以外。`convert` 系は Model → Data の `convert_data`・`xxx_data`・`convert_content`、`marshal` 系は Data → Model、それ以外は `get_media_model` など
- Interface と Repository のメソッド: `get_ids` → `bulk_get` → `bulk_save` → `bulk_delete` → `count` → 加算の `save_view_count` など。集約の子のテーブルのメソッドは、親のメソッドの後ろに子ごとにまとめる
- API の節: [api.md](api.md) の節は、モデルの番号の順に近づける。Auth → User → Setting → Channel → Userpage → Home・MediaView → Video・Audio・Blog・Comic・Picture・Chat → Live → Category・Hashtag・Relation → Series・Playlist・WatchLater・WatchHistory → Like・Comment・Message → Quip → Advertise → Payment → Analytics。`routers.py` の `add_router` は、先頭の Auth・User・Userpage・Channel・Live・Quip・Payment・Advertise・Analytics を変えない
- API の class のメソッド: `create` → `list_me` → `get_me` → `list` → `get` → `update` → `delete` → その API だけの操作。無いものは飛ばす
  - 閲覧や視聴の記録を作る補助の `create_view`・`create_watch` は、その API だけの操作として後ろに置く。アナリティクスは `get` → `get_compare` → `list_ai_history` → `create_ai_history` → `delete_ai_history` → `get_media` → `create_watch` → `create_impression` → `create_ai` → `create_media_ai` → `create_compare_ai`
  - その API だけの操作は、流れのあるものを起きる順 `create_upload` → `create_upload_part`、下のリソースを `get_hires` にする
  - パスが `/upload`・`/global`・`/subscribe` のように固定の語で始まる操作も、基本のメソッドの後ろに置く
  - 例: 動画は `create` → `list_me` → `get_me` → `list` → `get` → `update` → `delete` → `create_upload` → `create_upload_part`、チャンネルは `create` → `list` → `update` → `archive` → `save_subscribe` → `list_subscribe`、広告は `create` → `list_me` → `list_personal` → `list_global` → `get` → `update` → `delete` → `cancel` → `create_view` → `create_log` → `get_report`
- FE の hooks と useState: [frontend.md](frontend.md) の「hooks の並び」「hooks の前後の変数」「useState」に従う
