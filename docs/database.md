# DB の命名の決まり

モデルのフィールド名が列名になる。Data・DTO・Out・FE の型の項目も列と同じ名前にする。

次の決まりは `uv run python manage.py check` が検出する。検出のコードは `myus/db/checks.py`。
- `db_table` をクラス名のスネークケースにする
- `verbose_name_plural` を `"番号 クラス名"` にする
- 列名をスネークケースにし、頭にテーブル名を付けない
- 真偽値は `is_`・`has_`・`can_` で始める。日時は `_at`、日付は `_on` で終える
- インデックスは `ix_テーブル名`、一意制約は `uq_テーブル名` で始める。インデックスの名前は 30 文字まで

## 共通

- 英小文字・数字・`_` のスネークケースで、英字で始める。単語の間は `_` で区切る: `search_tag`。`searchtag` にしない
- 略語は「略語」の表にあるものだけ使う

## テーブル

- 単数形にする: `video`。`videos` にしない
- `Profile` に `user_profile` を付けない。`db_table` はクラス名のスネークケースにする: `PaymentLedgerEntry` は `payment_ledger_entry`
- `t_`・`m_` のような接頭辞は付けない
- 中間テーブルは、持ち主のテーブル名と中身のテーブル名をつなぐ: `playlist_audio`

## 管理画面の名前

- `verbose_name_plural` は `"番号 クラス名"` にする: `"01 User"`・`"11 PaymentLedgerEntry"`。日本語にしない
- 番号はファイルごとに 1 つ振る。順は user → channel → media → metadata → collection → interaction → moderation → advertise → notification → product → payment → analytics → log → es
- クラスは、ファイルの中でも関係の深いものを隣にする。決済は起きる順: `PaymentEvent` → `PaymentCustomer` → `PaymentSeller` → `Subscription` → `PriceNotice` → `Purchase` → `PaymentTransaction` → `PaymentPayout` → `PaymentLedgerEntry`

## 列

- 並びは [order.md](order.md) の「モデルの列」に従う
- 列名の頭にテーブル名を付けない: `Product` の `type`。`product_type` にしない
- 主キーは `id`、外に見せる ID は `ulid`
- 外部キーは参照先のテーブル名にし、役割があるときは役割の名詞にする: `channel`・`author`。`uid` にしない
- 外部キーではない ID の列も `_id` で終える: `object_id`
- 真偽値は `is_`・`has_`・`can_` で始め、`is_` の後ろは形容詞か過去分詞にする: `is_published`・`is_active`。`publish`・`is_publish` にしない
- 日時を持てば分かるものは、真偽値を持たず `_at` が空かどうかで表す: `deleted_at`。`is_deleted` にしない
- 日時は `_at`、日付は `_on` で終える。前は動詞の過去分詞にし、これから来る日時と日付は現在形にする: `created_at`・`published_at`・`expires_at`・`born_on`・`ends_on`。`created`・`publish_at`・`start_date`・`birthday`・`period` にしない
- 件数は `_count` で終える: `view_count`。`read` にしない。`free_pages`・`impression`・`attempts` のように名前で何の数か分かるものは付けなくてよい

## 初期値

- `default` は、作るときに必ず同じ値で始まる列だけに付ける。数の 0・最初の状態・まだ起きていない日時の印: `default=0`・`default=PaymentStatus.PENDING`
- `ulid` の `default=ulid.new` は付ける
- 作る人が決める列には付けない: `is_published`・`published_at` に `default=True`・`default=timezone.now` を付けない
- あとから列を足すときは、[backend.md](backend.md) の「モデルの列を足すとき」に従う

## インデックス

- 名前は `ix_テーブル名_列の言葉` にし、30文字までにする
- 列の順は、「等しい」で探す列を先、並べ替えや範囲で使う列を後ろにする。「等しい」で探す列どうしは、モデルの列の順にする
- 名前の列の言葉
  - フィールド名で書き、`_id`・`_at`・`_no`・`is_` を外す。`-created_at` も `-` を付けない
  - 同じ言葉で始まる列は1つにまとめる
  - テーブル名と同じ言葉の列は書かない
  - 30文字を超えるときは、後ろの列から外す。それでも超えるときは、テーブル名を略語で縮める

```python
models.Index(fields=["type", "type_id", "ip_address"], name="ix_access_log_type_ip_address")
models.Index(fields=["processed_at", "occurred_at"], name="ix_payment_event_processed")
models.Index(fields=["channel", "is_published"], name="ix_picture_channel_published")
models.Index(fields=["is_published", "-created_at"], name="ix_picture_published_created")
models.Index(fields=["child_type", "child_id"], name="ix_media_relation_child")
models.Index(fields=["playlist", "sequence"], name="ix_playlist_audio_sequence")
models.Index(fields=["external_id", "occurred_at"], name="ix_payment_event_external")
models.Index(fields=["external_id"], name="ix_payment_tx_external")
```

## 一意制約

- 名前は `uq_テーブル名_列名` にする
- 列名は縮めない
- 同じ言葉で始まる列は1つにまとめる
- テーブル名の最後の言葉と最初の列名の頭の言葉が同じときは、1つにする

```python
models.UniqueConstraint(fields=["playlist", "audio"], name="uq_playlist_audio_playlist_id_audio_id")
models.UniqueConstraint(fields=["media_type", "object_id"], name="uq_series_media_type_object_id")
models.UniqueConstraint(fields=["aggregate_type", "aggregate_id", "seq"], name="uq_es_event_aggregate_seq")
```

## 略語

| 略語 | 元の言葉 | 使ってよい所 |
|---|---|---|
| `es` | event sourcing | どこでも |
| `ng` | no good | どこでも |
| `ip` | internet protocol | どこでも |
| `hires` | high resolution | どこでも |
| `tx` | transaction | インデックスの名前だけ |
| `ledger` | ledger entry | インデックスの名前だけ |
| `ad`・`ads` | advertise | モデル `Advertise` とその型・enum の値の名前・部品の名前・Props の `isAdvertise`・CSS のクラス名・URL・保存する値を除くすべて。ほかの言葉と組み合わせた名前だけ略し、`advertise`・`advertises` だけの名前は略さない。1つは `ad`・`Ad`・`AD`、一覧は `ads` |
