# 並び順の規約

[README](../readme.md) / [目次](index.html) / 関連：[バックエンド](backend.md)・[フロントエンド](frontend.md)・[DB の命名](database.md)

並び順には意味があるので、名前の a〜z の順にしない。項目や定義を足すときも末尾に足さず、決まりの位置に入れる。

## 時間の流れがあるもの

文言のキー・エラー・関数・docs の箇条など、時間の流れがあるものは起きる順に並べる。

```json
// よい例
"publishedAtPast": "公開日時は今日より前の日付にできません",
"publishedAtAfterPeriod": "公開日時は期間の終わりより前にしてください",
"publishedAtPassed": "公開日時を過ぎたので、公開日時は変えられません"

// だめな例
"publishedAtPassed": "公開日時を過ぎたので、公開日時は変えられません",
"publishedAtPast": "公開日時は今日より前の日付にできません"
```

## エラーの文言

`common.json` の `error` は、まとまりごとに並べる。まとまりの順は、共通の `forbidden`・`createFailed` などを先頭にし、そのあとは [ubiquitous.md](ubiquitous.md) の章の順にする。ユーザー → 作品とメディア → まとめる → つながる → 数 → お金 → 広告。まとまりの中は起きる順にし、見つからない → プラン → 入力 → 状態 → 失敗 の流れにする。新しいキーは、そのまとまりの中の起きる順の位置に入れる。ほかのまとまりの途中に入れない。

```json
// よい例
"seriesNotFound": "シリーズが見つかりません",
"seriesPlanRequired": "シリーズは有料プランで作成できます",
"playlistNotFound": "プレイリストが見つかりません",
"playlistLimit": "Free プランで作成できるプレイリストは3つまでです",

// だめな例
"membershipPlanRequired": "メンバーシップは Premium 以上のプランで開けます",
"analyticsPlanRequired": "アナリティクスは Premium 以上のプランで使えます",
"membershipHasMembers": "一度でも加入した人がいたメンバーシップは閉じられません",
```

## 同じ形は近くに

同じ型・同じ意味のものは近くにまとめる。

```typescript
// よい例
const [isUploading, setIsUploading] = useState<boolean>(false)
const [isModal, setIsModal] = useState<boolean>(false)
const [percent, setPercent] = useState<number>(0)

// だめな例
const [isUploading, setIsUploading] = useState<boolean>(false)
const [percent, setPercent] = useState<number>(0)
const [isModal, setIsModal] = useState<boolean>(false)
```

## 型の項目

Data・DTO・In・Out・FE の型の項目は、次の順に並べる。対応するモデルがある型は、モデルの列の並びを一番の基準にし、モデルと同じ並びにする。作るときの引数と、`const { title, content } = data` のように取り出すときも、元の型の定義の順にする。関数の引数もこの順にする。ただし、絞り込みに使う ID のリストは ID の後ろに置く: `get_videos(id, owner_id, channel_id, user_id, media_ids, search, sort, limit, offset)`。FE のコンポーネントの Props は対象外。FE の `api/schema` の型は、BE の同じ名前の In・Out と同じ並びにし、画面から送るファイル `image?: File` などは一番下に置く。

1. ID: `id` → `ulid` → つながりの ID。`author_id`・`parent_id`・`object_id` など。種類と ID の組は離さず、種類を ID のすぐ前に置く: `object_type`・`object_id`、`aggregate_type`・`aggregate_id`、`type`・`type_id`、`type`・`object_id`、`type_name`・`object_ulid`。空になりうる ID（空文字の `parent_ulid` など）は、API の入力の型（In と、それを受ける DTO）でだけ、空にならない ID の後ろに置く。Data はモデルと同じく外部キーの位置に置く。作品を指す `media_type`・`ulid` も組にする。シリーズの `media_type` のように、入れる作品の種類を表すものは組にしない
2. 値: 意味の近いものを並べる。区分・数・本文・金額などで、`MoneyData` も値として扱う
3. 状態と日時: 公開の状態と公開日時 `is_published`・`published_at`、掲載の状態と期間 `is_published`・`ends_on` など。`None` になりうる日時 `deleted_at` もここ。`None` になりうる値 `ai_provider` と、生年月日 `born_on` のような日付の値は、値に置く。状態と日時の中は、真偽値 → 日付 → `None` になりうる日付の順にする。真偽値どうしは Data（モデル）と同じ並びにする
4. `created_at` → `updated_at`
5. オブジェクトとリスト。`list[int]` のような値のリストもここ
6. `None` になりうるオブジェクト

```python
# よい例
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

# だめな例
class ChatData:
    id: int
    ulid: str
    channel: ChannelData
    created_at: datetime
    title: str
    view_count: int
```

## モデルの列

ID → 関係 → 値 → 数 → ManyToMany → 状態 → 日時 → `created_at`・`updated_at` の順にする。`created_at`・`updated_at` は必ず一番最後に置く。`=` の位置はそろえ、名前の長さが変わったら同じクラスの列を全部そろえ直す。

- 関係: 外部キーと、`transaction_id`・`type_no` と `object_id` のように別のテーブルを指す列
- 値: 文字・文章・ファイル・種類・`status`・通貨など、選ぶ値を含む
- 数: 金額・回数・数・順番。通貨と金額のように組になる値は離さない
- 状態: `is_` で始まる真偽値
- JSON や一覧の値は、状態の後ろ、日時の前に置く
- メディアの6つのモデルは、共通の列をどれも同じ並びにする: `id`・`ulid`・`channel`・`category`・`title`・`content` →（メディアごとの列）→ `view_count`・`like`・`hashtag`・`is_limited`・`is_published`・`published_at`・`created_at`・`updated_at`。メディアごとの列は `content` の後ろにまとめ、共通の列の間には入れない。その中は値 → 状態 → 日付の順にする: 動画は `image`・`video`・`convert`・`encode_status`・`is_ad_shown`、チャットは `ends_on`・`sale_ends_on`
- 種類と ID の組は離さず、種類を ID のすぐ前に置く: `object_type`・`object_id`、`event_type`・`event_id`。外の ID の `external_id` は関係に置く
- 日時の中は、日付 → `None` になりうる日付の順にする: `published_at`・`ends_on`

```python
# よい例
class PaymentEvent(models.Model):
    id           = models.BigAutoField(primary_key=True)
    provider     = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    event_id     = models.CharField(max_length=255)
    payload      = models.TextField(blank=True)
    last_error   = models.TextField(blank=True)
    attempts     = models.PositiveIntegerField(default=0)
    occurred_at  = models.DateTimeField()
    processed_at = models.DateTimeField(default=DATETIME_MIN)
    created_at   = models.DateTimeField(auto_now_add=True)

# だめな例
class PaymentEvent(models.Model):
    id           = models.BigAutoField(primary_key=True)
    provider     = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    event_id     = models.CharField(max_length=255)
    payload      = models.TextField(blank=True)
    occurred_at  = models.DateTimeField()
    processed_at = models.DateTimeField(default=DATETIME_MIN)
    attempts     = models.PositiveIntegerField(default=0)
    last_error   = models.TextField(blank=True)
    created_at   = models.DateTimeField(auto_now_add=True)
```

## 決まった並び

- ユーザーのモデル: `User` → `UserProfile` → `UserMypage` → `UserCustom` → `UserNotification` → `UserPlan`
- メディア: `MediaType` の定義の順。`Video` → `Audio` → `Blog` → `Comic` → `Picture` → `Chat`
- 定義: 汎用のもの → 一覧 → 詳細。`lib/query/options.ts` などでは `user` を先頭に置く
- 変換の関数: `convert` 系 → `marshal` 系 → それ以外
- Interface と Repository のメソッド: `get_ids` → `bulk_get` → `bulk_save` → `bulk_delete` → 判定の `is_liked` など → `count` → 加算の `save_view_count` など
- API の class のメソッド: `create` → `list_me` → `get_me` → `list` → `get` → `update` → `delete` → その API だけの操作。無いものは飛ばす。そのリソースのメインの操作を先にし、`create_view`・`create_watch` のような閲覧や視聴の記録を作る補助の操作は、その API だけの操作として後ろに置く。アナリティクスは `get` → `get_media` → `create_watch`。その API だけの操作は、流れのあるものを起きる順の `create_upload` → `create_upload_part` にし、下のリソースを同じ順の `get_hires` → `update_hires` → `delete_hires` にする。パスが `/upload`・`/global`・`/subscribe` のように固定の語で始まる操作も、基本のメソッドの後ろに置く。動画は `create` → `list_me` → `get_me` → `list` → `get` → `update` → `delete` → `create_upload` → `create_upload_part`、チャンネルは `create` → `list` → `update` → `save_subscribe` → `list_subscribe`、広告は `create` → `list_me` → `list_personal` → `list_global` → `get` → `update` → `delete` → `create_view`
- import: [backend.md](backend.md) の「インポート」と [frontend.md](frontend.md) の「インポート順序」に従う
- FE の hooks と useState: [frontend.md](frontend.md) の「hooks の並び」「hooks の前後の変数」「useState」に従う
