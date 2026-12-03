# DB の命名規約

[README](../readme.md) / [目次](index.html) / 関連：[バックエンド](backend.md)・[ドメイン](domain.md)・[並び順](order.md)

モデルのフィールド名が列名になる。Data・DTO・Out・FE の型の項目も列と同じ名前にする。

## 共通

- 英小文字・数字・`_` のスネークケースで、英字で始める
- 単語の間は `_` で区切る

```python
# よい例
db_table = "search_tag"

# だめな例
db_table = "searchtag"
```

- 略語は「略語」の表にあるものだけ使う

## テーブル

- 単数形にする
- `db_table` はクラス名をスネークケースにした名前にする
- `t_`・`m_` のような接頭辞は付けない
- 中間テーブルは、持ち主のテーブル名と中身のテーブル名をつなぐ

```python
# よい例
class PaymentLedgerEntry(models.Model):
    class Meta:
        db_table = "payment_ledger_entry"

db_table = "video_hashtag"

# だめな例
db_table = "videos"

class Profile(models.Model):
    class Meta:
        db_table = "user_profile"
```

## 列

### 並び

[order.md](order.md) の「モデルの列」に従う。

### テーブル名を繰り返さない

列名の頭にテーブル名を付けない。

```python
# よい例
class Product(models.Model):
    type = models.CharField(...)

# だめな例
class Product(models.Model):
    product_type = models.CharField(...)
```

### 主キー

`id` にする。外に見せる ID は `ulid` にする。

### 外部キー

参照先のテーブル名にする。役割があるときは役割の名詞にする。外部キーではない ID の列も `_id` で終える。

```python
# よい例
channel = models.ForeignKey(Channel, ...)
author = models.ForeignKey(User, ...)
object_id = models.PositiveBigIntegerField()

# だめな例
uid = models.ForeignKey(User, ...)
```

### 真偽値

`is_`・`has_`・`can_` で始める。`is_` の後ろは形容詞か過去分詞にする。

```python
# よい例
is_published = models.BooleanField()
is_active = models.BooleanField()

# だめな例
publish = models.BooleanField()
is_publish = models.BooleanField()
```

日時を持てば分かるものは、真偽値を持たず `_at` が空かどうかで表す。

```python
# よい例
deleted_at = models.DateTimeField(blank=True, null=True)

# だめな例
is_deleted = models.BooleanField()
```

### 日時と日付

日時は `_at`、日付は `_on` で終える。前は動詞の過去分詞にし、これから来る日時と日付は現在形にする。

```python
# よい例
created_at = models.DateTimeField(auto_now_add=True)
published_at = models.DateTimeField()
expires_at = models.DateTimeField()
born_on = models.DateField()
ends_on = models.DateField()

# だめな例
created = models.DateTimeField(auto_now_add=True)
publish_at = models.DateTimeField()
start_date = models.DateTimeField()
birthday = models.DateField()
period = models.DateField()
```

### 件数

`_count` で終える。`free_pages`・`impression`・`attempts` のように、名前で何の数か分かるものは付けなくてよい。

```python
# よい例
view_count = models.IntegerField()

# だめな例
read = models.IntegerField()
```

## 初期値

作るときに必ず同じ値で始まるものだけ `default` を付ける。数の 0、最初の状態、まだ起きていない日時の印などが当たる。作る人が決めるものには付けない。

```python
# よい例
view_count = models.IntegerField(default=0)
status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default=PaymentStatus.PENDING)
is_published = models.BooleanField()
published_at = models.DateTimeField()

# だめな例
is_published = models.BooleanField(default=True)
published_at = models.DateTimeField(default=timezone.now)
```

あとから列を足すときは、[backend.md](backend.md) の「モデルの列を足すとき」に従う。

## インデックス

`ix_テーブル名_列の言葉` にし、30文字までにする。

列の順は検索のしかたで決める。「等しい」で探す列を先にし、並べ替えや範囲で使う列を後ろにする。「等しい」で探す列どうしは、モデルの列の順にする。

```python
# よい例
models.Index(fields=["type", "type_id", "ip_address"], name="ix_access_log_type_ip_address")
models.Index(fields=["processed_at", "occurred_at"], name="ix_payment_event_processed")

# だめな例
models.Index(fields=["ip_address", "type", "type_id"], name="ix_access_log_ip_address_type")
models.Index(fields=["occurred_at", "processed_at"], name="ix_payment_event_occurred")
```

名前は次のように付ける。

- 列はフィールド名で書き、`_id`・`_at`・`_no`・`is_` を外す
- `-created_at` も `-` を付けずに書く
- 同じ言葉で始まる列は1つにまとめる
- テーブル名と同じ言葉の列は書かない
- 30文字を超えるときは、後ろの列から外す。それでも超えるときは、テーブル名を略語で縮める

```python
# よい例
models.Index(fields=["channel", "is_published"], name="ix_picture_channel_published")
models.Index(fields=["is_published", "-created_at"], name="ix_picture_published_created")
models.Index(fields=["child_type", "child_id"], name="ix_media_relation_child")
models.Index(fields=["playlist", "sequence"], name="ix_playlist_audio_sequence")
models.Index(fields=["external_id", "occurred_at"], name="ix_payment_event_external")
models.Index(fields=["external_id"], name="ix_payment_tx_external")

# だめな例
models.Index(fields=["parent"], name="comment_parent_idx")
```

## 一意制約

`uq_テーブル名_列名` にする。

- 列名は縮めない
- 同じ言葉で始まる列は1つにまとめる
- テーブル名の最後の言葉と最初の列名の頭の言葉が同じときは、1つにする

```python
# よい例
models.UniqueConstraint(fields=["playlist", "audio"], name="uq_playlist_audio_playlist_id_audio_id")
models.UniqueConstraint(fields=["media_type", "object_id"], name="uq_series_media_type_object_id")
models.UniqueConstraint(fields=["aggregate_type", "aggregate_id", "seq"], name="uq_es_event_aggregate_seq")

# だめな例
models.UniqueConstraint(fields=["playlist", "audio"], name="playlist_audio_uniq")
models.UniqueConstraint(fields=["media_type", "object_id"], name="uq_series_media_media_type_object_id")
models.UniqueConstraint(fields=["aggregate_type", "aggregate_id", "seq"], name="uq_es_event_aggregate_type_aggregate_id_seq")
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
