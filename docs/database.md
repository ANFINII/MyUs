# DB の命名規約

テーブル・列・インデックス・一意制約の名前の付け方を決める。DB は MySQL で、テーブルは Django のモデルで作る。モデルのフィールド名がそのまま列名になるので、この規約はモデルのフィールド名の決まりでもある。Data・DTO・Out・FE の型の項目も、列と同じ名前にそろえる。

元にしたのは [DB命名規則一覧｜テーブル名・カラム名・インデックス名・制約名](https://www.r-jc.jp/news-blog/4875/db%E5%91%BD%E5%90%8D%E8%A6%8F%E5%89%87%E4%B8%80%E8%A6%A7%E3%83%86%E3%83%BC%E3%83%96%E3%83%AB%E5%90%8D%E3%82%AB%E3%83%A9%E3%83%A0%E5%90%8D%E3%82%A4%E3%83%B3%E3%83%87%E3%83%83%E3%82%AF%E3%82%B9%E5%90%8D%E5%88%B6%E7%B4%84%E5%90%8D/) で、Django と MySQL に合わないところだけ変えている。

## 共通

- 名前は英小文字・数字・アンダースコアのスネークケースで書き、英字で始める
- 単語の間は必ず `_` で区切る

```python
# よい例
db_table = "search_tag"

# だめな例：単語の区切りがない
db_table = "searchtag"
```

- 略語は使わない。使ってよいのは「略語」の表にあるものだけ

## テーブル

### 単数形にする

テーブル名は名詞の単数形にする。Django の既定とモデルのクラス名に合わせるため。

```python
# よい例
class Video(MediaModel):
    class Meta:
        db_table = "video"

# だめな例
class Video(MediaModel):
    class Meta:
        db_table = "videos"
```

### クラス名と同じにする

`db_table` は必ず書き、モデルのクラス名をスネークケースにした名前にする。

```python
# よい例
class PaymentLedgerEntry(models.Model):
    class Meta:
        db_table = "payment_ledger_entry"

# だめな例：クラス名とテーブル名が違う
class Profile(models.Model):
    class Meta:
        db_table = "user_profile"
```

### 接頭辞を付けない

`t_`・`m_` のような種類を表す接頭辞は付けない。

### 中間テーブルは2つのテーブル名をつなぐ

持ち主のテーブル名を先に、中身のテーブル名を後にする。

```python
# よい例
db_table = "video_hashtag"
db_table = "playlist_audio"
```

## 列

### 主キー

主キーは `id` にする。外に見せる ID は `ulid` にする。

### 外部キー

参照先のテーブル名の単数形にし、列名は Django が付ける `_id` で終わる形にする。役割があるときは、参照先の名前ではなく役割の名詞にする。

```python
# よい例
channel = models.ForeignKey(Channel, ...)  # 列は channel_id
author = models.ForeignKey(User, ...)      # 列は author_id。役割の名詞
owner = models.ForeignKey(User, ...)       # 列は owner_id

# だめな例：参照先が分からない
uid = models.ForeignKey(User, ...)
```

外部キーではない ID の列も `_id` で終える。`object_id`・`external_id` など。

### 真偽値

`is_`・`has_`・`can_` で始める。`is_` の後ろは、今の列の言葉をそのまま使う。

```python
# よい例
is_publish = models.BooleanField()
is_deleted = models.BooleanField()

# だめな例：真偽値だと分からない
publish = models.BooleanField()
deleted = models.BooleanField()
```

### 日時と日付

日時は `_at` で終える。前は動詞の過去分詞にする。これから来る時刻は `expires_at` のように現在形でよい。日付は `_date` で終える。

```python
# よい例
created_at = models.DateTimeField(auto_now_add=True)
updated_at = models.DateTimeField(auto_now=True)
published_at = models.DateTimeField()
birth_date = models.DateField()

# だめな例
created = models.DateTimeField(auto_now_add=True)
publish_at = models.DateTimeField()
start_date = models.DateTimeField()  # 日時なのに _date
```

作った日時と更新した日時を持つテーブルは、`created_at`・`updated_at` の名前にする。持たないテーブルに足す必要はない。

### 件数

数を持つ列は `_count` で終える。

```python
# よい例
follower_count = models.IntegerField(default=0)
view_count = models.IntegerField(default=0)

# だめな例：何の数か分からない
read = models.IntegerField(default=0)
count = models.IntegerField(default=0)
```

ページ数のように、名前で何の数か分かり、ほかのサービスでもよく使う言い方のものは `_count` を付けなくてよい。`free_pages`・`impression`・`attempts` など。

### テーブル名を繰り返さない

列名にテーブル名を入れない。

```python
# よい例
class Product(models.Model):
    type = models.CharField(...)

# だめな例
class Product(models.Model):
    product_type = models.CharField(...)
```

## インデックス

### 名前の形

`ix_テーブル名_列の言葉` にする。列の言葉は次のように書く。

- 列はモデルのフィールド名で書き、`_id`・`_at`・`_no` を外す。`is_` は外さない
- 新しい順に並べる `-created_at` も、`-` を付けずに書く
- 同じ言葉で始まる列は1つにまとめる。`child_type`・`child_id` は `child`
- テーブル名と同じ言葉の列は書かない。`playlist_audio` の `playlist` など

```python
# よい例
models.Index(fields=["channel", "is_publish"], name="ix_picture_channel_is_publish")
models.Index(fields=["is_publish", "-created_at"], name="ix_picture_is_publish_created")
models.Index(fields=["child_type", "child_id"], name="ix_media_relation_child")
models.Index(fields=["playlist", "sequence"], name="ix_playlist_audio_sequence")

# だめな例：後ろに _idx を付けている
models.Index(fields=["parent"], name="comment_parent_idx")
```

### 30文字に収める

Django はインデックスの名前を30文字までしか付けられない。超えるときは、次の順に縮める。

1. 2つ目より後ろの列を、後ろから外す
2. それでも超えるときは、テーブル名を「略語」の表の略語で縮める

```python
# 2つ目の列を外す
models.Index(fields=["external_id", "occurred_at"], name="ix_payment_event_external")

# 略語で縮める
models.Index(fields=["external_id"], name="ix_payment_tx_external")
models.Index(fields=["occurred_at"], name="ix_payment_ledger_occurred")
```

## 一意制約

`uq_テーブル名_列名` にする。一意制約の名前は63文字まで付けられるので、インデックスと違って列名を縮めず、DB の列名をそのまま並べる。

```python
# よい例
models.UniqueConstraint(fields=["playlist", "audio"], name="uq_playlist_audio_playlist_id_audio_id")

# だめな例：後ろに _uniq を付けている
models.UniqueConstraint(fields=["playlist", "audio"], name="playlist_audio_uniq")
```

主キーと外部キーの制約の名前は決めない。MySQL では主キーの名前が必ず `PRIMARY` になり、外部キーの制約の名前は Django が付けるため。

## 略語

ここにある略語だけ使ってよい。

| 略語 | 元の言葉 | 使ってよい所 |
|---|---|---|
| `es` | event sourcing | どこでも |
| `ng` | no good | どこでも |
| `ip` | internet protocol | どこでも |
| `hires` | high resolution | どこでも |
| `tx` | transaction | インデックスの名前だけ |
| `ledger` | ledger entry | インデックスの名前だけ |
