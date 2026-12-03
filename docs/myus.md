# MyUs - 総合メディアプラットフォーム SNS 設計書

[目次](index.html)

## MyUs の売り

いろんな種類の作品を作る人が、全部を1か所に置いて、そのまま売れる場所。最初は、楽曲・絵・漫画をまたいで作るボカロや同人の投稿者に絞る。手数料の比べは [research.md](research.md) にある。

- 種類を問わず1か所に置ける。ほかのサービスは、YouTube は動画、pixiv はイラスト・漫画・小説、note は文章、Spotify は音、BOOTH は販売と、扱う種類が決まっている。MyUs では、楽曲・MV・ジャケットの絵・漫画・制作の話を1つのチャンネルとシリーズにまとめられる。カテゴリーとハッシュタグの先頭を VOCALOID にしているのも、この投稿者に合わせている
- 見せる場所と売る場所が同じ。ハイレゾの FLAC、試し読み付きの漫画、商用の可否を付けた原寸の画像、ブログの続きを、見せている所でそのまま売れる
- 投稿者の取り分は 85% で、決済の手数料は運営者が持つ。YouTube のメンバーシップの 70% や note より見劣りしないが、pixivFANBOX の約 90%、BOOTH の約 94% より少ないので、取り分だけでは勝てない
- 作品をそのまま渡す。画像は変換せずに保存し、ハイレゾは FLAC のまま売る

弱いところ：

- 機能の1つ1つは、どれも専門のサービスに既にある。売りは機能ではなく、まとまっていること
- まとめて置く良さは、投稿者と見る人が集まって初めて出る。最初の人をどう集めるかが一番の課題
- YouTube に似た画面は使いやすいが、違いには見えにくい

## システム設計図

### データモデル構造

```
【User System】
User
  ├─ UserProfile (個人情報)
  ├─ UserMypage (公開情報)
  ├─ UserCustom
  ├─ UserNotification
  ├─ UserPlan
  └─ Channel
        └─ is_default

【Channel System】
Channel
  ├─ owner
  ├─ avatar
  ├─ name
  ├─ description
  ├─ is_default
  └─ メディアコンテンツ
        ├─ videos
        ├─ audios
        ├─ blogs
        ├─ comics
        ├─ pictures
        └─ chats

【Media Contents】
※ 全メディアは Channel に紐づく

Video
  ├─ channel
  ├─ 動画ファイル、変換ファイル、サムネイル、変換の状態
  └─ カテゴリー、ハッシュタグ、いいね、閲覧数

Audio
  ├─ オーディオファイル、ジャケット画像、歌詞
  └─ Hires (販売するハイレゾ音源。1曲に1つ)

Blog

Comic
  ├─ ComicPage
  └─ ページ順序管理

Picture
  └─ PictureImage 1回の投稿に5枚まで。縮めた画像・原寸・幅・高さ・ファイルの大きさ・形式

Chat

Series チャンネルの同じ種類の投稿をまとめる。メディアとは独立
  └─ SeriesMedia (media_type・object_id・並び順)

Playlist ユーザーが作るオーディオの並び
  ├─ PlaylistAudio
  └─ 楽曲の順序管理、公開・非公開

MediaRelation 親作品と派生作品をつなぐ。親と子それぞれの種類と ID

【Interaction System】
Comment
  ├─ 階層構造
  └─ いいね機能付き

Message
  ├─ スレッド対応
  ├─ TipTap エディタ対応
  ├─ MessageReaction (絵文字のリアクション)
  └─ MessagePoll (投票)
        ├─ MessagePollOption (選択肢)
        └─ MessagePollVote (票)

Follow
Subscribe チャンネル登録
WatchLater 後で見る動画
Notification
  └─ 確認済み/削除済み管理

【Payment】詳しくは「決済システム」
PaymentEvent 決済会社から届いたイベント
PaymentCustomer
  ├─ Subscription
  └─ PaymentTransaction
       ├─ PaymentLedgerEntry
       └─ Purchase (誰がどの商品を買ったか)
Product 売る物の種類。ブログの有料部分・ハイレゾ音源・漫画・画像の原寸・チャット・メンバーシップ
  ├─ ProductItem 売る物のメディア・チャンネル
  └─ Price 値段
       ├─ PriceExternal 決済会社の値段の ID
       └─ Purchase
PaymentSeller 商品を売る人の受け取り口座
PaymentPayout
EsEvent / EsOutbox 集約のイベント
EsProjectionProgress Projector が反映した集約のイベントの位置
EsLedgerEntryIndex 帳簿に同じ明細を二重に記帳しないための索引

【Master & Others】
Category
Hashtag
NgWord
SearchTag ユーザー検索タグ
AccessLog
ViewLog
AnalyticsCount
Advertise
※ 料金プランはテーブルではなく `myus/domain/payment/plan.py` の定数
```

## データモデル詳細

### ユーザーシステム

#### User
- 認証情報
- アバター画像
- アクティブ状態、スタッフ権限

#### UserProfile
- 個人情報
- 連絡先
- 住所情報

#### UserMypage
- 公開プロフィール情報と自己紹介文 `bio`
- バナー画像
- フォロワー/フォロー数カウント

#### UserCustom
- 見る人ごとの見え方の好み。設定の画面は `/setting/custom`
- 再生バーの色 `bar_color`
- オーディオのプレーヤーの色 `player_color`
- 全体広告を出すか `is_ad_shown`。出さないにできるのは `Plan.is_hide_global_ad` が真のプランだけ
- AI 連携 `ai_provider`。ユーザーが自分の API キーを入れ、Gemini・OpenAI・Claude から選ぶ。キーは暗号にして `ai_encrypted_key` に持ち、画面には末尾の4文字 `ai_key_suffix` だけを出す。設定は `PUT`・`DELETE /setting/custom/ai`

#### UserNotification
- メディアタイプ別通知設定
- アクション別通知設定

#### UserPlan
- 料金プラン情報。決済会社の顧客 ID・サブスクリプションは `PaymentCustomer`・`Subscription` に持つ
- 支払状態
- プラン開始/終了日

### チャンネルシステム

#### Channel
YouTube のチャンネルと同様の概念。1人のユーザーが複数のチャンネルを所有でき、各チャンネルにメディアコンテンツを投稿する。

- **owner**: チャンネル所有者
- **ulid**: ユニーク識別子
- **avatar**: チャンネルアバター画像
- **name**: チャンネル名
- **description**: チャンネル説明
- **subscriber_count**: 登録者数
- **is_default**: デフォルトチャンネルフラグ
  - ユーザー作成時に1つのデフォルトチャンネルが自動生成される
  - メディア投稿時、明示的な指定がない場合はデフォルトチャンネルに投稿
- **archived_at**: アーカイブした日時。空なら公開中
  - アーカイブは YouTube のチャンネルの非表示と同じく、消さずにほかの人から隠す。`PUT /channel/{ulid}/archive`・`archive_user_channel` で、アーカイブと解除を切り替える
  - アーカイブすると、ユーザーページのチャンネル・登録中のチャンネルの一覧と、作品の一覧・検索・詳細から外す。作品は、メディアの `FilterOption` の `is_published` が真のときに、チャンネルがアーカイブされていないものだけにする。持ち主は管理画面で今までどおり見られる
  - 最初のチャンネルはアーカイブできない `error.channelArchiveDefault`。メンバーシップを開いているとアーカイブできない `error.channelArchiveMembership`。先に閉じる
  - 有料の作品を買った人の扱いは、作品を非公開にしたときと同じ
- **created_at/updated_at**: 作成/更新日時

#### チャンネルの利用フロー
1. アカウント登録時にデフォルトチャンネルが自動作成される
2. メディア投稿時、ユーザーのデフォルトチャンネル `is_default=True` を取得
3. メディアはチャンネルに紐づいて作成される
4. メディア一覧・詳細では `channel.owner` から作者情報を取得

### メディアコンテンツ

#### 共通機能（MediaModel）
- **channel**: 所属チャンネル
- **ulid**: ユニーク識別子
- タイトル、説明文
- カテゴリー、ハッシュタグ
- いいね機能
- 閲覧数カウント
- メンバー限定 `is_limited`。「メンバーシップ」の節
- 公開/非公開設定
- 公開日時。公開中は、公開にしていて公開日時を過ぎたもの
  - 作るときと、まだ公開日時を過ぎていないときの編集では、今日より前の日付を `error.publishedAtPast` にする。今日の日付なら、時刻が過ぎていてもそのまま保存する
  - 公開日時を過ぎたら、公開日時だけ変えられない。違う日時が送られたら `error.publishedAtPassed` にする。題名・説明・公開と非公開の切りかえは変えられる
- 作成/更新日時
- 検索対応

#### Video（動画）
- 動画ファイル、変換済みファイル
- サムネイル画像
- 変換の状態 `encode_status`。`Encoding`・`Done`・`Failed`
- 全体広告を入れるか `is_ad_shown`。投稿者が投稿と編集の画面で決める。外せるのは `Plan.is_video_ad_off` が真のプランだけ。そうでないプランでは、外す設定を送っても入れるとして保存し、あとでプランを下げた投稿者の動画も、詳しい画面では入れるとして返す
- 全体広告は本編の前に1本と、再生10分ごとに1本流す。途中の広告は、プレーヤーが本編を止めて上に重ね、終わるか飛ばすと続きから再生する。終わりまで10秒を切った所では流さない
- 詳細のプレーヤーは video.js 10 の `@videojs/react` で組み、部品は `widgets/Video/` に置く。本番の HLS は MPEG-TS なので、再生には `HlsJsVideo` を使う
- 一覧のカードは `<video>` をそのまま使い、カーソルを乗せたら音を消して再生し、外したら最初に戻す
- 詳細のプレーヤーの操作
  - 再生ボタンの横に10秒戻すボタンと10秒送るボタンを出す。秒数はオーディオのプレーヤーと同じ `SKIP_SECONDS`
  - 設定のメニューで速度と画質を選ぶ。速度は 0.5〜2 倍、画質は HLS のときだけ出す
  - キーボードは、プレーヤーを押してから使う。キーは features.md の[ショートカット](features.md#ショートカット)
  - 画面の左右をダブルクリック、スマホではダブルタップで10秒戻す・送る
  - ボタンにカーソルを乗せると、何のボタンかとキーを出す
  - ピクチャーインピクチャーのボタンを出す。AirPlay は Safari で近くに端末があるときだけボタンが出る
  - 進み具合のバーにカーソルを乗せると、その位置の時刻と場面の画像を出す。画像を読み込めない動画は時刻だけ
  - シアターモード。サイドバーを残したまま、動画を画面の高さいっぱいに広げる
- 続きから再生：見た位置を5秒ごとと一時停止のときにブラウザに保存し、次に開いたときに知らせを出す。10秒より前と、終わりの10秒は保存しない。最後まで見たら消す。保存は動画50本まで。保存する関数は `utils/functions/media/video.ts` にある
- ピクチャーインピクチャーで続ける：再生中に詳細から別のページに移ると、同じ位置からピクチャーインピクチャーで再生を続ける。詳細のプレーヤーが消えるときに URL と位置を `VideoPipProvider` に渡し、レイアウトの `widgets/VideoPip` が見えない `<video>` で鳴らす。止めてから移ったとき・動画の詳細に移ったときは出さない。閉じたら終わり、タブに戻すとその動画の詳細に移る。どちらも見た位置を保存するので、詳細で続きから再生できる。ブラウザが許さないときは出さずに終える

- アップロード
  - 動画のファイルは API を通さず、ブラウザから保存先に分けて直接上げる。API の CloudFront の待ち時間と、1回で S3 に送れる 5GB の上限を超えるため
  - 本番は S3 のマルチパートのアップロード。開発は、DEBUG のときだけの `upload_part` が `MEDIA_ROOT/.multipart/` に部分を受け取り、作成と編集のときにつなげる
  - 処理は `utils/functions/file.py` の `start_multipart_upload` などで、`S3Storage` かどうかで分ける
  - 途中でやめた分割は、S3 の設定で7日で消える

1. `POST /media/video/upload`：持ち主・拡張子と、大きさがプランの上限を超えないかを確かめ、分割のアップロードを始める。保存先と ID を署名した札 `token`・1つの大きさ・数を返す
2. `POST /media/video/upload/part`：番号ごとに、1時間だけ使える PUT の URL を返す。EC2 のロールの鍵が数時間で切れるので、FE は送る直前に10個ずつ取る
3. FE の `useVideoUpload` が 100MB ずつ3つ並べて PUT する。送った量をボタンに出す
4. 作成と編集の API には、ファイルの代わりに札を `video_upload` で渡す。ほかの確かめのあと、札の持ち主を確かめ、保存先に届いた部分を調べてつなげ、本当の大きさと ffprobe で中身を確かめる。だめなら消して `error.fileTooLarge`・`error.fileTypeInvalid`

- 変換
  - 動画は変換前の `Encoding` のまま保存し、worker の `encode_videos` が古い順に ffmpeg で HLS に変換する。docker-compose では `myus_encoder` で動かす
  - 処理は `utils/functions/convert/video_encoding.py` の `convert_video_first`・`convert_video_rest`
  - 1つの画質の変換の時間切れは、動画の長さの10倍で、短くても10分
  - 変換は次の2段に分ける

1. 先に 480p だけを HLS に変換し、そのプレイリスト `{名前}_480p.m3u8` を `video` に入れて `Upgrading` にする
   - 元の動画が 480p より小さいときは、一番低い画質を使う
   - 一覧のプレビューの `{名前}_convert.mp4` は、この HLS をエンコードし直さずに MP4 にまとめて作る
   - 続けて3回失敗したら壊れたファイルとみなして `Failed` にし、それ以上は試さない
2. `Encoding` の動画が無いときに、`upgrade_videos` が `Upgrading` の動画を古い順に処理する。待っている動画の 480p を先に全部作るため
   - 元の動画は、`video` と同じ名前で始まり `_` の付かないファイルを `original_video_path` で探す
   - 残りの画質を変換し、全部の画質をまとめた `{名前}_master.m3u8` と場面の画像を上げて、`video` をマスタープレイリストに替えて `Done` にする。替えたら、元の動画を保存先から消す
   - 失敗したときは 480p のまま `Done` にし、元の動画は残す
   - 元の動画を1回だけデコードして `split` で分け、残りの画質と場面の画像を1回の ffmpeg で作る。画質ごとに別々に変換するより、CPU の時間が約4割少ない
   - GPU を使うときだけは、画質ごとに変換し、場面の画像は `create_scene_file` で作る

- 変換の状態の出し方
  - 公開の一覧・詳細には `Upgrading` と `Done` の動画を出す
  - 管理画面の一覧では、`Upgrading` を「完了（高画質を変換中）」と出す
  - `Failed` の動画は、管理画面の一覧に「変換に失敗しました」と出す。編集で動画のファイルを上げ直すと `Encoding` に戻り、失敗した前の動画のファイルは消す
- 場面の画像
  - 進み具合のバーの上に出す
  - 一定の間隔で場面を取り、160×90 の画像を横10列に並べた1枚の JPEG にして、動画と同じ場所に `{名前}_scene.jpg` で置く
  - 場面は100枚までで、間隔は動画の長さを100で割って切り上げた秒数、短い動画は1秒
  - DB には持たず、FE が動画の URL から画像の場所を、動画の長さから間隔を決める。間隔の決め方を変えるときは FE の `utils/functions/media/video.ts` の `sceneInterval` も合わせる
  - 作れなかったときは変換を止めず、画像なしで終える

#### Audio（オーディオ）
- オーディオファイル。編集画面で差し替えられ、差し替えたときは楽曲の大きさも測り直す
- 変換の状態 `encode_status`。`Encoding`・`Done`・`Failed`・`LowBitRate`
- オーディオは変換前の `Encoding` のまま保存し、動画と同じ worker の `encode_videos` が古い順に処理する。ffprobe で音声の形式とビットレートを読み、MP3 への変換と音の大きさの測定をして `Done` にする。処理は `utils/functions/convert/audio_converter.py`。続けて3回失敗したら `Failed` にする。公開の一覧・詳細には `Done` のオーディオだけを出し、`Failed` のオーディオは管理画面の一覧に「変換に失敗しました」と出す。編集でファイルを差し替えると `Encoding` に戻る
  - MP3 は変換せずにそのまま使う。変換し直すと音が悪くなるため
  - MP3 以外は、WAV・FLAC・AAC・Ogg などどれも、320kbps の MP3 に変換する。`Done` に保存できたら元のファイルは消す。`Failed` のときは、動画と同じく元のファイルを残す
  - WAV・AIFF の `pcm_*`・FLAC のように音を削らない形式を除き、ビットレートが 192kbps より低いものは、リトライせずに `LowBitRate` にし、管理画面の一覧に上げ直すよう出す。元のファイルは `Failed` と同じく残す。測った値は作ったときの値より少し低く出るので、180kbps を境にしている
- 楽曲ごとの音の大きさの違いをならす。アップロードのときに ffmpeg の loudnorm で大きさ LUFS を測り、-14 LUFS より大きい楽曲だけ、その差を dB で `gain` に入れる。範囲は 0〜-20。再生するときは、音量にその分を掛けて下げる。`utils/functions/media/common.ts` の `gainVolume`。ファイルは書き換えない。小さい楽曲を上げることはしない
- ジャケット画像。無ければチャンネルのアバターを出す
- 再生時間は DB に持たない。一覧のカードにカーソルを乗せたとき・再生したときに、ブラウザが楽曲の情報の metadata だけを読んで出す。再生中の楽曲のカードは出したままにする
- 一覧のカードのジャケットを押すと、画面の下のミニプレイヤーで再生する。ページを移っても再生を続け、楽曲が終わったら同じ一覧の次の楽曲に進む。`AudioPlayerProvider`・`widgets/MiniPlayer`
- 詳細のプレイヤーの横と、一覧のカードにカーソルを乗せると出る「＋」から、プレイリストに足す。その場で新しいプレイリストも作れる。`widgets/PlaylistAdd`
- 歌詞テキスト。行の頭に LRC の書き方の時刻 `[mm:ss.xx]` があれば、詳細画面で再生に合わせて今の行を光らせて自動でスクロールし、行を押すとそこから再生する。時刻が無ければそのまま出す。`widgets/Lyric`・`utils/functions/media/audio.ts`
- 時刻は、オーディオの作成・編集画面の「歌詞の時刻を付ける」のモーダル `pages/manage/audio/LyricEditor` で、楽曲を再生しながら行ごとに記録できる。歌詞と時刻もその場で直せ、±0.1 秒の調整・同期の見え方の確認ができる。「反映する」で歌詞の欄に戻し、フォームの保存で保存する。作成画面では選んだオーディオファイルをそのまま再生する
- ハイレゾ音源の販売。再生用のオーディオとは別に、販売用の FLAC を編集画面で上げると、その楽曲が有料の販売データ `Hires` になる
  - 売れる人の条件と通貨の決め方は「Product」の節
  - 音質は 24bit で、サンプリングレートは 48kHz〜192kHz。アップロードのときに ffprobe で読んで保存し、決まりは `domain/media/audio/validation.py` の `validate_hires` が保存の前に確かめる
  - ハイレゾ音源はオーディオの集約の中に置く。`AudioData.hires: HiresData | None`。オーディオの Repository が一緒に取り、`bulk_save` でハイレゾ音源の作成・更新・削除まで行う。`hires` を `None` にして保存すると、ハイレゾ音源の行も消える
  - 値段は 300〜5,000。ドルは 3.00〜50.00。値段は `Product` に持つ
  - 長さが1時間以上のハイレゾ音源を投稿できるのは `Plan.is_long_hires` が真のプランだけ。アップロードのときに ffprobe で長さを読み、`HIRES_LONG_SECONDS` 以上でプランが足りなければ `error.hiresLongPlanRequired` にする。長さは保存しないので、プランを下げても、上げてあるハイレゾ音源はそのまま売れる
  - 購入した人がいるときは、ハイレゾ音源を外すことも、楽曲を削除することもできない。`error.saleStopPurchased`・`error.deletePurchased`。販売を止めることはできる
  - ファイルは変換せずに、公開しない置き場 `STORAGES["private"]` に置く。開発は `myus/private`、本番は別の S3 のバケット
  - 詳細 `GET /media/audio/{ulid}` は、`hires`・`product`・`is_purchased` を返す。`hires` はサンプリングレートとビット深度で、売っていなければ null。`product` は `ulid`・`price`。ファイルの場所は返さない
  - ダウンロード `GET /media/audio/{ulid}/hires`・`get_hires_url`：投稿者と購入した人にだけ、5分 `PRIVATE_URL_EXPIRE` だけ使える URL を返す。購入していなければ `error.hiresNotPurchased`
  - 編集画面の「ハイレゾ音源の販売」`pages/manage/audio/HiresSale`：FLAC の先頭の STREAMINFO を読んで、24bit・48kHz〜192kHz かと値段の範囲を確かめてから送る。`utils/functions/media/audio.ts` の `flacHires`・`hiresError`。この送信だけタイムアウトを30分 `LARGE_UPLOAD_TIMEOUT_MS` にする。販売中は切り替えを入れたまま固定し、止めるのは「販売をやめる」のボタンにする。プランが足りないときや口座が無いときは切り替えを押せなくし、案内 `widgets/PlanHint` を出す
  - 詳細画面：投稿者と購入した人には「ダウンロード」、ほかの人には購入の枠 `widgets/Paywall` を出す。ブログの有料部分と同じ部品
  - 本番は S3 の署名付き URL。開発は `config/storages.py` の `SignedFileSystemStorage` が署名付きの URL `/private/{token}` を作り、DEBUG のときだけの `serve_private` が署名と期限を確かめて渡す

#### Blog（ブログ）
- リッチテキスト `richtext`
- サムネイル画像
- プロモーションを含むか `is_promotion`。投稿者が作成と編集の画面で決め、真なら詳細画面に「この記事はプロモーションを含みます」と出し、一覧のカードに PR の印を付ける
- 詳細画面に見出しの目次 `widgets/Toc` を出す。見出しにはリンクをコピーするボタン、コードの枠にはコピーのボタンを付ける
- 有料部分 `paid_text` と値段。有料部分があれば `Product` を作り、値段はそこに持つ。有料部分を空にすると `Product` を消す
  - 売れる人の条件と通貨の決め方は「Product」の節。有料部分か値段を変えるときだけ確かめるので、プランを下げても、付けてある有料部分はそのまま売れ、ほかの項目の編集もできる
  - 値段は 300〜50,000。ドルはセントで同じ数。値段の範囲は `domain/payment/product/validation.py` が確かめる。有料部分と値段の組み合わせの誤りは FE で出す
  - 5,000 を超える値段を付けられるのは `Plan.is_high_price` が真のプランだけで、足りなければ `error.highPricePlanRequired` にする。境の値は `standard_price_max`。値段を変えるときだけ確かめるので、プランを下げても、付けてある値段のまま売れる
  - 購入した人がいるときは、有料部分を空にして無料にすることも、記事を削除することもできない。`error.saleStopPurchased`・`error.deletePurchased`。販売を止めることはできる
  - 詳細 `GET /media/blog/{ulid}` は、投稿者本人と買った人にだけ `paid_text` を返す。ほかの人には空にして、`product` と `is_purchased` を返す。`product` は `ulid`・`price` で、売っていなければ null。一覧には有料部分を入れない
  - 買う：`POST /payment/product/checkout` に `product.ulid` を送る。「Product」の節

#### Comic（漫画）
- メイン画像
- ComicPage による複数ページ管理
- ページ順序制御
- 作成・編集画面のページのエディタ `widgets/ImageListEditor` で、ページを足す・外す・並べ替える。画像と同じ部品。編集では `PUT /media/comic/{ulid}` に、残すページの保存先のパスと新しいページの目印の空の文字を並べた `pages` と、新しいページのファイル `new_pages` を送る。外したページの行は消し、残すページの行は消さずに並びだけ変える。行を作り直すと、django_cleanup が残すページのファイルまで消すため
- 販売するときは、投稿者が決めたページ数までを試し読みにし、その先は購入した人と投稿者だけに URL を返す
  - 売れる人の条件と通貨の決め方は「Product」の節。値段は作成のあと、編集画面で付ける
  - 値段は 300〜5,000。ドルは 3.00〜50.00。範囲の外は `error.comicPriceRange`
- 表紙を除く全部のページは、配信しない保存先 `STORAGES["comic"]` に置く。開発は `myus/private` の `comics/`、本番は別の S3 のバケット `COMIC_BUCKET_NAME`。表紙は一覧に出すので公開の保存先のまま
  - ページの URL は `create_comic_page_url` で作る、1時間 `COMIC_URL_EXPIRE` だけ使える署名付き URL。URL が外に出ても、期限が過ぎれば見られない
  - 署名付き URL は取るたびに変わるので、管理画面の取得はページを `path`・`url` の組で返し、編集では `path` で残すページを送る。一覧ではページを返さない
- 詳細画面では `widgets/ImageViewer` で1ページずつ切りかえる

#### Picture（画像）
- 1回の投稿に5枚まで上げられる。1枚は20MBまで。行は `PictureImage` に持つ
- 上げた画像は変換しない。縮めず、作り直さず、配信しない保存先 `STORAGES["picture"]` にそのまま置く。開発は `myus/private` の `pictures/`、本番は別の S3 のバケット `PICTURE_BUCKET_NAME`
  - 撮った場所などの情報だけを消す。JPEG・PNG・WebP の EXIF・XMP・IPTC・テキストを外し、画素はそのまま残す。向きの情報だけは、外すと横向きに出るので、向きだけの EXIF を入れ直す。GIF はそのまま
  - Pillow でファイルの頭だけを読み、画面に出る向きでの幅・高さと形式を保存する
  - 見せる URL は `create_picture_image_url` で作る、1時間 `PICTURE_URL_EXPIRE` だけ使える署名付き URL。漫画のページと同じく、取得は画像を `path`・`url` の組で返す
- 一覧のカードに出すサムネイルは、1枚目から長い辺を 1280 に縮めて作り直し、公開の保存先に置いて `Picture.image` に入れる。変換するのはサムネイルだけ。編集で1枚目が変わったときだけ作り直す
- 作成・編集画面では、漫画のページと同じ部品 `widgets/ImageListEditor` で5枚まで足す・外す・並べ替える。編集では `PUT /media/picture/{ulid}` に、残す画像の保存先のパスと新しい画像の目印の空の文字を並べた `images` と、新しい画像のファイル `new_images` を送る。残す画像の行は消さずに並びだけ変える。管理画面の一覧では画像を返さない。画像をまとめて送るので、作成と編集の送信だけタイムアウトを30分 `LARGE_UPLOAD_TIMEOUT_MS` にする
- 詳細画面では、漫画と同じ `widgets/ImageViewer` で1枚ずつ切りかえる。選んだ画像の幅・高さ・形式を右に寄せて出す。画像の上では右クリックのメニューとドラッグを止める
- 原寸の販売。値段を付けると `Product` を作り、買った人は投稿の全部の画像をダウンロードできる。保存しているのは上げた画像そのものなので、見せる画像とダウンロードする画像は同じファイル。見るのは誰でも全部できる
  - 売れる人の条件と通貨の決め方は「Product」の節。値段は作成のあと、編集画面で付ける
  - 値段は 300〜50,000。ドルは 3.00〜500.00。範囲の外は `error.picturePriceRange`。5,000 を超える値段を付けられるのは `Plan.is_high_price` が真のプランだけで、足りなければ `error.highPricePlanRequired`。値段を変えるときだけ確かめる
  - 買った人が商用で使ってよいかを、投稿者が `is_commercial` で決める。著作権の扱いは投稿者に任せる
  - 販売の入力は漫画と同じ `widgets/SaleInput` に、商用の可否の切り替えを入れる
  - 購入した人がいるときは、販売をやめることも、投稿を削除することもできない
  - 詳細 `GET /media/picture/{ulid}` は、`images`・`is_commercial`・`product`・`is_purchased` を返す
  - ダウンロード `GET /media/picture/{ulid}/url`・`get_picture_url`：投稿者と購入した人にだけ、全部の画像の1時間だけ使える、ダウンロードとして渡す URL を返す。販売していなければ `error.pictureNotForSale`、購入していなければ `error.pictureNotPurchased`
  - URL には、タブで開かずに保存されるよう、ダウンロードとして渡す指定 `response-content-disposition` を付ける。ハイレゾ音源の URL も同じ関数 `create_download_url` で作る
  - 詳細画面では、投稿者と購入した人には「ダウンロード」、ほかの人には購入の枠 `widgets/Paywall` を出す。どちらにも枚数と商用の可否を出す。ダウンロードは全部の画像を、少しずつ間を空けて続けて落とす

#### Chat（チャット）
- 期限 `ends_on`。空のときは無期限で、期限を過ぎると書き込めなくなる
- メッセージは WebSocket `ws/chat/detail/<ulid>` でリアルタイムに届く。メッセージは「Message」の節
- スレッド数、参加者数カウント
- 通知音。開いているチャットに、ほかの人のメッセージが届いたときに鳴らす。チャットの上の欄で、鳴らさない・すべてのメッセージ・メンションのときだけ `ChatSound` から選ぶ
- 有料チャット。チャットへの参加を有料コンテンツとして売る。値段を付けると `Product` を作り、行があれば有料。チャットに有料の印のカラムは持たない
  - 売れる人の条件と通貨の決め方は「Product」の節。値段は作成のあと、編集画面で付ける
  - 値段は 500〜50,000。ドルは 5.00〜500.00。範囲の外は `error.chatPriceRange`。10,000 を超える値段を付けられるのは `Plan.is_high_price` が真のプランだけで、足りなければ `error.highPricePlanRequired`
  - 販売の締め切り `sale_ends_on` は投稿者が決める。期限 `ends_on` があるときは必須で `error.salePeriodRequired`、期限より前の日にする。期限より前かは `domain/media/chat/validation.py` が確かめる。締め切りを過ぎると買えない `error.saleClosed`
  - 買った人は、期限まで参加できる。期限が無ければ、買ってから30日。参加できる期限が切れたら買い直せる。参加できる期限は `Purchase.expires_at` に持つ
  - 参加できるのは、期限内の購入がある人と投稿者だけ。判定は `get_chat_joinable_data`。読む・書き込む・WebSocket でつなぐのすべてで確かめる
    - 詳細 `GET /media/chat/{ulid}` は、`product`・`is_purchased`・`sale_ends_on` と、買った人には参加できる期限 `expires_at` を返す。参加できる期限はチャットの詳細の欄に出す。参加できない人には、題名・説明など外側だけ返し、`messages` を空にする
    - スレッドの返信 `GET /media/interaction/message/{message_ulid}`・メッセージの作成・編集は、参加できない人には `error.chatNotPurchased` を返す。自分のメッセージの削除は、参加できる期限が切れてもできる
    - WebSocket は、Cookie の `access_token` でユーザーを確かめ、参加できない人の接続を閉じる
  - 詳細画面では、参加できない人にはメッセージの欄の代わりに購入の枠 `widgets/Paywall` を出し、WebSocket につながない。販売の締め切りがあれば枠に出す。締め切りを過ぎたら、購入のボタンの代わりに「販売は終わりました」と出す。締め切りの日は、日付だけを今日の日付と比べる
  - 購入した人がいるときは、無料にすることも、販売の締め切りを早めることも、チャットを削除することもできない。販売を止めることはできる。`error.saleStopPurchased`・`error.salePeriodShortened`・`error.deletePurchased`
  - 購入した人がいるときは、期限は延ばすことしかできない。早める・外す・期限の無いチャットに付けるのは `error.periodShortened`
  - 期限を延ばすと、前の期限を参加できる期限にしている購入の `expires_at` を、新しい期限まで延ばす。チャットの保存と同じトランザクションで行う `extend_chat_purchase_data`。延びた人には、投稿者から通知 `Extend` を送る。通知設定はチャットの通知 `is_chat` に従う
  - 参加できる期限が3日以内に切れる人には、投稿者から通知 `Expire` を送る。`notify_chat_expiring` が1日2回探す。同じチャットをもっと先の期限で買い直した人には送らず、3日以内に同じ通知を送っていれば送り直さない。通知設定はチャットの通知 `is_chat` に従う

#### Series（シリーズ）
- 投稿者が、同じチャンネル・同じ種類の投稿をまとめる。6種類すべてで使える
- メディアのテーブルには持たず、中間テーブル `SeriesMedia` の `media_type`・`object_id`・`sequence` でつなぐ。シリーズを削除しても投稿には影響しない。投稿を削除すると `SeriesMedia` からも外す
- 1つの投稿が入るシリーズは1つだけ。`media_type`・`object_id` で一意
- 作る・編集するのは `Plan.is_series` が真のプランだけ。解約したあとも、詳細・ユーザーページへの表示は残り、削除はできる
- 作る・名前を変える・削除する・投稿を足す/外す/並べ替えるのは投稿管理のシリーズの画面 `/manage/series`
- 詳細の API の `series` に、同じシリーズの公開中の投稿を、決めた並び順で返す
- ユーザーページの「シリーズ」のタブに、選んでいるチャンネルのシリーズを出す。`GET /media/collection/series?channel=`。公開中の投稿が無いシリーズは出さず、押すと公開中の1本目の詳細へ
- シリーズの画面は `/userpage/series/$ulid`。`GET /media/collection/series/{ulid}` で、チャンネルと公開中の投稿を決めた並び順で返す。投稿を押すとその詳細へ移り、共有もできる。ボタンは、そのチャンネルのシリーズのタブへ戻る「ユーザーページ」だけ。見た目はプレイリストの画面と同じ `pages/userpage/Collection.module.scss` を使う
- 詳細のシリーズの欄では、「シリーズ」を押すとユーザーページのシリーズのタブへ、シリーズ名を押すとシリーズの画面へ移る

#### Playlist（プレイリスト）
- ユーザーがオーディオを集めて並べる。楽曲の並びは `PlaylistAudio` の `sequence` で持つ
- 公開・非公開をプレイリストごとに選ぶ。非公開は作った人だけが見られる
- 1つのプレイリストに入る楽曲は200曲まで。同じ楽曲は1回だけ入る
- どのプランでも作れる。作れる数は `Plan.max_playlist` で、超えると `error.playlistLimit`。数は作るときだけ確かめるので、プランを下げても上限を超えた分は残り、編集もできる
- 公開されていない楽曲は、楽曲の持ち主以外には出さない
- 説明文は1000文字まで。サムネイルは中の楽曲の画像から選び、その画像を `image` に入れる。選んでいないときは1曲目の画像にする
- 名前・説明文・サムネイル・公開・楽曲の並びは `PUT /media/collection/playlist/{ulid}` でまとめて保存し、楽曲を1つ足すのは `POST /media/collection/playlist/{ulid}/audio`
- 自分のプレイリストは投稿管理の `/manage/playlist` に、ほかの投稿管理と同じ表で並ぶ。行を選んでまとめて削除できる
- 編集の画面は `/manage/playlist/$ulid`。名前・説明文・サムネイル・公開・楽曲の並び替えと外すことができ、ボタンは「保存」と、管理の一覧へ戻る「戻る」
- 再生の画面は `/userpage/playlist/$ulid`。「すべて再生」「シャッフル再生」でミニプレイヤーに流し、公開していれば共有できる。ボタンは、作った人のユーザーページへ戻る「戻る」だけ
- ユーザーページの「投稿」の右の「プレイリスト」に、その人の公開プレイリストだけを出す

#### MediaRelation 親作品と派生作品
- 派生作品の投稿者が、元にした作品を親作品として選んでつなぐ。種類をまたいでつなげ、6種類すべてで使える。有料チャットは今は親作品にも派生作品にもできない
- 投稿ごとに、ほかの人が使ってよい範囲を決める仕組みは持たない。元にした作品を使ってよいかは、投稿者の自己責任とする
- メディアのテーブルには持たず、中間テーブル `MediaRelation` の `parent_type`・`parent_id`・`child_type`・`child_id` でつなぐ。投稿を削除すると、親作品としても派生作品としても外す
- 親作品は1つの作品に10個まで。`domain/relation/validation.py` の `RELATION_PARENT_MAX_COUNT`
- 親作品に選べるのは、公開中で、派生作品より先に作った作品だけ。先に作ったものだけにすることで、A が B の親作品で B が A の親作品のような輪ができない
- 親作品の投稿者の承認は要らない。つながれたら親作品の投稿者に `Relation` の通知を送る。通知設定は `is_relation`。通知の対象は子作品で、押すと子作品を開く。返すときは、`title` に受け取る人の親作品のタイトルを、`child_title` に子作品のタイトルを入れる。1つの子作品が同じ人の親作品を2つ以上つないだときは、その1つのタイトルを出す。親作品が非公開か削除で見つからないときは、その通知を出さない
- 派生作品の投稿者は、親作品をまとめて入れ替える。`PUT /media/metadata/relation/{media_type}/{ulid}`
- 親作品の投稿者は、自分の作品から派生作品を外せる。`DELETE /media/metadata/relation/{media_type}/{ulid}/children/{child_type}/{child_ulid}`
- 詳細に出す親作品の一覧と派生作品の数は `GET /media/metadata/relation/{media_type}/{ulid}`、派生作品の一覧はホームと同じ形で `GET /media/metadata/relation/{media_type}/{ulid}/children` が返す。どちらも公開中の作品だけで、有料チャットは出さない
- 画面では、詳細のハッシュタグの下に、親作品へのリンクと「派生作品 N件」を出す。投稿者には編集のアイコンを出し、ハッシュタグと同じくその場で親作品を検索して選び、保存する。検索はホームの検索を使う
- 「派生作品 N件」を押すと `/media/{種類}/{ulid}/relation` に移り、ホームと同じカードの並びで派生作品を出す。親作品の投稿者には、派生作品を外す一覧に切り替えるボタンを出す

### インタラクションシステム

#### Comment
- 階層構造
- メディアタイプと ID による汎用的な関連付け
- いいね機能
- 返信数カウント

#### Message
- チャット内でのメッセージ
- スレッド対応。返信がある親のメッセージには、返信の件数と返信した人 `reply_authors` を付ける。一覧を返すときに、チャットの返信をまとめて取って親ごとに分ける。画面では返信した人のアイコンを3人まで出し、返信が0件のメッセージには出さない
- TipTap エディタ対応
- メンション。`@` を付けて人を呼ぶと、呼ばれた人に通知 `Mention` が届く。編集で新しく呼んだ人にも届き、前から呼んでいた人には送り直さない。候補はそのチャットに書き込んだ人と投稿者。通知設定は `is_mention`
- AI への質問。AI 連携を設定した人が、チャットの詳細で質問すると、直近50件のメッセージを添えて AI に聞く。`POST /media/interaction/message/ai`・`ask_chat_ai`。使うモデルは MyUs が `utils/functions/map.py` の `ai_model` で決める。返答は入力欄に入れ、本人が直して投稿する。FE の状態と handler は `components/hooks/useAi.tsx` にまとめる

#### MessageReaction
- メッセージに付ける絵文字のリアクション。メッセージ・ユーザー・絵文字を1行で持ち、この組で一意
- 絵文字は `ReactionEmoji` の18個。選ぶ窓では6個ずつ3行に並べる。DB には `ThumbsUp` のような名前を入れ、絵文字にするのは FE
- `POST /media/interaction/message/<ulid>/reaction` で付け外しする。付いていれば外し、付いていなければ付ける。メッセージと同じく、チャットに参加できる人だけ
- メッセージの一覧とスレッドを返すときは、リアクションをまとめて取り、絵文字ごとの数 `reaction_count` と自分が付けたか `is_reacted` を付ける
- 付け外ししたら WebSocket で `toggle_reaction` を配る。配るのは、メッセージ・付け外しした人・絵文字・数と、付け外しした人が付けているか

#### MessagePoll
- メッセージに付ける投票。選択肢 `MessagePollOption` は2〜10個で、1人が選べる数 `vote_limit` と締め切り `ends_at` を作った人が決める
- 票は `POST /media/interaction/message/<ulid>/poll/vote`、作った人が締め切るのは `PUT /media/interaction/message/<ulid>/poll/close`。締め切りを過ぎると締め切った扱いになる
- 投票は匿名にする。選択肢ごとの数 `vote_count`・投票した人数 `voter_count`・自分が選んだか `is_voted` だけを返し、誰がどれを選んだかは見せない

#### Follow
- フォロワー/フォロー関係管理
- 双方向の関係を記録

#### Subscribe
- ユーザーのチャンネル登録

#### WatchLater
- 後で見る動画。ユーザーと動画を1行で持ち、この組で一意。プランで制限せず、誰でも使える
- 動画の詳細で `POST /media/collection/watch-later` に `is_watch_later` を送って入れ外しする。入れたかどうかは詳細の `mediaUser.is_watch_later` で返す
- 一覧は `GET /media/collection/watch-later` が入れた日時の新しい順で返す。公開中の動画だけを出す
- 画面はサイドメニューの「後で見る」から開く `/menu/watch-later`

#### Notification
- 送信者 `sender`/受信者 `receiver`
- 通知タイプとオブジェクトの汎用的な関連付け
- 確認済み/削除済み状態管理

### マスターデータ・その他

#### Category / Hashtag
- カテゴリーは日本語と英語の名前を持つ。ハッシュタグは入力された名前だけ
- メディアはカテゴリーを必ず1つ持つ `ForeignKey`。メディアに使われているカテゴリーは削除できない
- ハッシュタグはメディアと多対多

#### NgWord
- ハッシュタグに使えない語

#### SearchTag
- ユーザー毎の検索タグ管理
- 表示順序制御

#### AccessLog
- IP アドレス記録
- アクセス対象の記録

#### ViewLog
- メディアの閲覧を1回ごとに1行で残す。メディアの種類・カテゴリー・見た人の地方・日時を持つ
- 残すのは、メディアの閲覧数 `view_count` を足したときだけ。同じ IP アドレスから続けて見ても、`AccessLog` で間を空けたものしか数えない
- 地方は、ログインしている人のプロフィールの国と都道府県から決める。ログインしていない人とプロフィールが空の人は空
- 全体広告の料金を、カテゴリーごと・地方ごとの閲覧数から決めるときの元にする。今は貯めるだけで、どこからも読まない

#### AnalyticsCount
- アナリティクスの元になる、日ごとの数。対象 `object_type`・`object_id`、何の数か `metric`、日付 `counted_on` ごとに1行で、起きるたびに `count` を1つ足す
- 対象は6つのメディアとチャンネルとユーザー。何の数かは閲覧・いいね・いいねの取り消し・コメント・登録・登録解除・フォロー・フォロー解除
- 行に投稿者 `owner` を持つ。作品を消しても、投稿者の合計から抜けない
- 解除は、行を消さずに解除として数える。期間に増えた数と減った数の両方が分かる
- 日付は日本時間で区切る
- プランに関わらず全員の数を残す。見られるのを Premium 以上にするのは、読む側で決める
- 閲覧は `view_count` を足したときだけ数える。フォローと登録は、状態が変わったときだけ数える
- 動画とオーディオの視聴時間は、何の数かを視聴 `Watch` にし、`count` に秒数を足す。FE の `useWatch` が再生している実際の時間をため、15秒ごとと、止めたとき・終わったときに `POST /analytics/watch`・`increment_media_watch` で送る。1回に送れるのは1〜60秒。画面を離れたときの、送る前の秒数は数えない。広告の動画は数えない
- 視聴者維持率のために、動画とオーディオの長さを20に分けた区間 `position` ごとに、何の数かを `Retention` にして数える。`useWatch` が1回の再生で通った区間を覚え、視聴時間と一緒に、まだ送っていない区間を `positions` で送る。同じ再生の中では、1つの区間を1回しか数えない。ほかの数の `position` は 0
- 視聴時間は、ほかの数と同じく API の日ごとの数で返す。平均視聴時間は、FE で視聴時間を閲覧数で割って出す。カードは、メディアを絞っていないときと、動画・オーディオのときだけ出す
- ユーザーページの閲覧は、対象をユーザーにして閲覧として数える。FE がユーザーページを開くたびに `POST /user/userpage/{ulid}/view`・`increment_userpage_view` を送り、同じ IP アドレスからは `AccessLog` で間を空けたものしか数えない
- 数を足すときは `AnalyticsMetric` に値を足す。テーブルは変えない
- メディアの閲覧には、どこから来たか `source` を持たせる。ほかの数は空。一意の決まりに `source` を含めるので、閲覧の行は入口ごとに分かれる
  - 入口 `AnalyticsSource` は、ホーム・メディアの一覧の Home、そこで検索していた Search、ユーザーページの Userpage、シリーズ・プレイリスト・後で見るの Collection、ほかの作品の詳細の Relation、そのほかの画面の Other、ほかのサイトの External、URL を直接開いた Direct
  - FE の `lib/source.ts` が、アプリの中の前の画面から決める。最初に開いた画面では `document.referrer` が別のサイトなら External、空か同じサイトなら Direct
  - 記録を始める前の閲覧は空のまま
- 読むのは `GET /analytics?period=28&media_type=Video`・`get_analytics`。料金プランの `is_analytics` が無い人は断る `error.analyticsPlanRequired`
  - 期間 `AnalyticsPeriod` は 7・28・90・365 日。今日までの期間と、その前の同じ長さの期間を読む
  - 何の数かごとに、日ごとの数 `counts` と前の期間の合計 `previous_total` を返す。合計は DB で日ごとに足す `sum_by_day`
  - 作品ごとの閲覧数は、期間に多く見られた上位10件。DB で作品ごとに足す `sum_by_object`。消した作品は出さない
  - 作品の閲覧と、ユーザーページの閲覧 `userpage` は分けて返す。日ごとに足すときは、メディアの行と、チャンネル・ユーザーの登録とフォローの行と、ユーザーページの閲覧の行を別々に読む
  - どこから来たか `sources` は、期間の作品の閲覧を入口ごとに足し、多い順に返す。DB で入口ごとに足す `sum_by_source`。入口が空の、記録を始める前の行は数えない
  - メディアで絞ると、閲覧・いいね・コメントと作品ごとの閲覧数が絞られる。登録とフォローは絞らない
  - 売上は口座を登録した人にだけ返す。帳簿の `Transfer`・`TransferReversal` を日ごとに足す。帳簿の金額は円なので通貨は円
- 1つの作品は `GET /analytics/{media_type}/{ulid}?period=28`・`get_media_analytics`。持ち主の作品だけ返し、ほかの人の作品は `error.forbidden` で断る。閲覧・いいね・コメントの推移と、どこから来たか、区間ごとに通った回数 `retention`、作品の閲覧数・いいねの合計を返す。`retention` は期間の行を `get_ids` → `bulk_get` で読んで足す。1つの作品の行は1年でも約 7,300 行なので、DB で足すメソッドは足さない。売上は、取引が作品につながっていないので返さない
  - 作品を引く処理は `usecase/media/common.py` を使い、そちらが数を足すのに `usecase/analytics/convert.py` を使うので、import が循環しないよう `usecase/analytics/core.py` に置いた

#### Advertise
- 広告コンテンツ管理
- 画像/動画対応。動画は個別広告も全体広告も5分まで
- 表示期間設定
- 全体/個別配信設定。`type` が `All` のものが全体広告、`One` のものが個別広告
- 全体広告は有料で、誰でも投稿管理の広告の画面から申し込める。掲載期間は1週間・2週間・4週間から選ぶ。作ると支払待ち `Pending` になり、払うと支払済み `Active` になって、払った日から掲載が始まる。審査はない
- 全体広告は、出す地域を1つ以上選ぶ。選んだ地域の人にだけ出す。全部を選べば、どこにでも出す
- 地域は `Region` の8つの地方で、東北・関東・中部・近畿・中国・四国・九州・海外。北海道は東北に、沖縄は九州に入れ、日本の外はすべて海外にする

料金は `domain/advertise/price.py` の定数で決める。料金 = 選んだ地方の料金の合計 × 段の倍率 × 週の数 × 形式の倍率。使う人が少ないうちは、地方ごとの決まった料金で売る。使う人が増えたら、段の倍率で料金が上がる。使った人の数は、`AccessLog` の直近30日の IP アドレスの数で数える。

| 地方 | 1週間の料金 |
|---|---|
| 関東 | 300円・$2 |
| 近畿・中部 | 200円・$1.5 |
| 東北・中国・四国・九州・海外 | 100円・$1 |

| 直近30日に使った人 | 段の倍率 |
|---|---|
| 1,000人まで | 1倍 |
| 10,000人まで | 3倍 |
| それより多い | 10倍 |

| 形式 | 倍率 |
|---|---|
| 画像だけ `Image` | 1倍 |
| 動画 `Video` | 2倍 |

- 動画の長さで倍率を分けない。動画の広告は5秒で飛ばせるので、見る人が必ず見るのはどの長さも5秒で同じになる
- 作成の画面は `GET /payment/advertise/price` で見積もりを出す。支払の `POST /payment/advertise/checkout` は、送られた額を使わずにサーバーで計算し直し、払う額を広告の `price`・`currency` に残す
- 支払待ちのうちは、動画や地域を替えると料金を計算し直す。払ったあとは、画像だけの広告に動画を足せず、料金の高くなる地域にも替えられない
- 全体広告は表示のたびに、見る人の地域を選んだものから1件を選ぶ。払った額に比べて表示が遅れている広告を先に選び、どの広告も表示回数が1週間あたりの料金に比例するようにする。表示の進み具合は `usecase/advertise/convert.py` の `ad_pace` で、表示回数 ÷ 1週間あたりの料金と掲載が始まってからの日数の積で出す。同じなら、その中からランダムに選ぶ
- 見る人の地域は、ログインしている人のプロフィールの国と都道府県から `utils/functions/map.py` の `prefecture_region` で決める。ログインしていない人や、都道府県を入れていない人には、全部の地域を選んだ広告だけを出す
- 全体広告を選んで返したときに、表示回数 `impression` を1つ増やす。全体広告を出さない設定の人には出さないので数えない。クリック数 `view_count` とは別に数え、投稿管理の広告の一覧に両方を出す
- 動画の詳細では、動画のある全体広告だけから選ぶ。本編の前と途中に流し、右の欄にも同じ広告を出す。動画のある全体広告が無ければ、全体広告は出さない。`GET /advertise/global` の `is_video` で分ける
- 掲載が始まってから3日以内なら、広告主が編集の画面から掲載をやめられる。返す額 = 払った額 × 残りの日数 ÷ 掲載の日数で、使った日数の分を引く。`POST /payment/advertise/cancel` が Stripe に一部の返金を頼み、広告をキャンセル済み `Canceled` にする。決済手数料は Stripe が返さないので、MyUs の持ち出しになる
- 返金を頼むために、払ったときの取引の id を広告の `transaction_id` に残す。返金の webhook は、ほかの返金と同じく帳簿に記録する

### 決済システム

決済会社から届いたイベントを `PaymentEvent` に追記し、これを正とする。イベントソーシングの形で、ほかのテーブルはイベントから作る投影にし、イベントを流し直せば作り直せる。確定申告・帳簿のために、期間ごとの売上・返金・決済手数料・消費税の集計と、銀行への入金の照合ができるようにする。

#### 方針

- **`None` を使わない**：`| None` の代わりに、判別共用体・初期値 `""`・`0`・`datetime.min`・`Failed` の型で表す
- **金額は `MoneyData` で包む**：`amount: int` を単独で関数の引数にしない
- **`provider` は `PaymentEvent`・`PaymentCustomer`・`PaymentSeller`・`PaymentPayout`・`PriceExternal` だけが持つ**：サブスクリプション・取引は顧客からたどる
- **決済会社の ID `external_id` は文字列として持つだけ**：ドメインの側で中身を解釈しない
- **売り手は User**：別の `Merchant` テーブルは作らない。受け取り口座は `PaymentSeller` に、User と口座 ID の対応で持つ。MyUs のプランは、商品のオーナー `Product.owner` が空の商品で表す

#### 商品の責任の所在

MyUs で売るものは、プラン・メンバーシップ・有料コンテンツのどれも、MyUs が売り手として決済の責任を持つ。Stripe Connect の destination charge で、決済は MyUs の Stripe のアカウントで行い、売上を商品のオーナーの口座に送る。YouTube のメンバーシップ・pixivFANBOX・Patreon も、プラットフォームが売り手になる同じ形。

| 責任 | 持つ人 |
|---|---|
| 値段を決める・販売を止める・メンバーシップを閉じる | 商品のオーナー `Product.owner`。プランは MyUs |
| 売るものの中身 | 商品のオーナー |
| 決済・領収書・特定商取引法の表示 | MyUs |
| 買った人からの問い合わせ・返金 | MyUs。返金では、オーナーに送ったお金も送金の取り消しで取り戻す |
| チャージバック | MyUs。負けたお金はまず MyUs の残高から引かれる |
| Stripe の Product・Price・サブスクリプション | MyUs の Stripe のアカウントに作る |
| 売上の受け取り | 商品のオーナーの口座 `PaymentSeller`。MyUs は利用料 15% `PLATFORM_FEE_RATE` を引く |

投稿者が自分の Stripe のアカウントで売り手になる direct charge にはしない。値段の変更・退会のときの解約・メンバーかの判定を、MyUs が一か所で扱えなくなるため。

#### 全体像

```mermaid
flowchart TB
    User[ユーザー] -->|申し込み・解約| API["API<br/>/payment/subscription/checkout・/payment/subscription/cancel"]
    API -->|PaymentInterface| Stripe[Stripe]
    Stripe -->|webhook| Webhook["API /payment/webhook<br/>署名を検証して記録し、すぐ 200 を返す"]
    Webhook --> PE[(PaymentEvent<br/>受信の記録)]
    PE --> Worker["worker<br/>process_payment_events"]
    Worker --> Apply{apply_payment_event<br/>イベントの種類}

    Apply -->|サブスクリプション| Command["save_subscription_event_data<br/>Subscription 集約"]
    Command -->|必要なイベントだけ追記| ES[(es_event<br/>集約の履歴)]
    Command -->|追記後の状態| SubProj["save_subscription_data<br/>save_user_plan_data"]
    SubProj --> SubTables[(Subscription<br/>UserPlan<br/>PaymentCustomer)]

    Apply -->|支払・返金・購入・広告| TxCommand["save_captured_transaction_data<br/>save_refunded_transaction_data<br/>Transaction 集約"]
    TxCommand -->|必要なイベントだけ追記| ES
    TxCommand -->|追記後の状態| TxProj["project_transaction_data"]
    TxProj --> TxTables[(PaymentTransaction)]
    Apply -->|入金| PoCommand["save_provider_payout_data<br/>Payout 集約"]
    PoCommand -->|必要なイベントだけ追記| ES
    PoCommand -->|追記後の状態| PoProj["project_payout_data"]
    PoProj --> PoTables[(PaymentPayout)]
    Apply -->|支払・返金・入金・購入・広告| LeCommand["save_recorded_ledger_data<br/>save_linked_ledger_data<br/>Ledger 集約"]
    LeCommand -->|必要なイベントだけ追記| ES
    LeCommand -->|記帳した明細| Index[(es_ledger_entry_index)]
    LeCommand -->|追記したイベント| LeProj["project_ledger_data"]
    LeProj --> LeTables[(PaymentLedgerEntry)]
    Apply -->|購入・返金| PayProj["save_purchase_data・record_refund"]
    PayProj --> PayTables[(Purchase)]

    SubTables --> Screen[マイページ・料金プランの画面]
    TxTables --> Ledger[export_ledger<br/>帳簿の CSV]
    PoTables --> Ledger
    LeTables --> Ledger
```

- `PaymentEvent` の届いた事実と `es_event` の集約の履歴が正で、ほかのテーブルはそこから作る投影。`replay_payment_events` で作り直せる
- worker の反映は1件ずつ1つのトランザクションで行い、集約への追記と投影の保存も同じトランザクションに入る。失敗したら全部戻り、次の回にもう一度反映する

| 観点 | 仕組み |
|---|---|
| 決済会社 | `PaymentInterface` の裏に隠し、Stripe の実装は `myus/adapter/outbound/payment/stripe/` に置く |
| 受信 | webhook は検証と記録だけにし、反映は worker が行う（Inbox） |
| 重複 | `PaymentEvent` の `(provider, event_id)` 一意制約。同じ webhook は1回だけ処理する |
| 届く順番 | サブスクリプション・取引・入金・帳簿は集約が判断する（古い事実・同じ状態ではイベントを生まない） |
| 同時に届いたとき | `es_event` の `(aggregate_type, aggregate_id, seq)` 一意制約でぶつけ、コマンドを取り直す（楽観ロック） |
| 集約 | `state.py`・`event.py`・`decide.py`・`apply.py` に分けた、I/O を持たない関数 |
| 失敗 | worker が再試行する。回数と戻し方は下の「失敗とやり直し」 |
| 帳簿 | 明細は追記だけ。売上・返金・決済手数料を符号付きの金額と消費税額で持つ。決済会社と会計年度ごとの Ledger 集約に記帳し、閉じた年度には記帳しない |
| イベントの形 | 保存した JSON スキーマと比べ、過去のイベントを読めなくなる変更を検査する |

#### 通貨
- プランの料金は円だけ。値段を円にまとめ、海外はアダプティブプライシングで換算する方針に合わせた。アダプティブプライシングを使えるようになるまでは、海外のユーザーも円で払う
- 有料コンテンツとメンバーシップの値段は、まだ円とドル。値段を付けたときの投稿者の国/地域 `UserProfile.country` で決め、日本は円、それ以外はドル。`utils/functions/map.py` の `country_currency`
- 金額は最小単位で持つ。$4.00 は 400
- 国/地域の候補は YouTube Premium の対象国・地域に中国を足した121。`Country`

#### PaymentEvent
- 決済会社から届いたイベントの webhook を1件ずつ追記する。本文・内容は更新・削除しない。`provider` と `event_id` で一意。同じイベントが何度届いても1回だけ処理する
- webhook は検証して記録したら 200 を返すだけにし、投影への反映は worker の `process_payment_events` が古い順に行う
- `processed_at`：反映した日時。未反映は `datetime.min`。`attempts`・`last_error`：反映に失敗した回数と最後のエラー
- `payload`：受け取ったままの本文
- `content`：決済会社に依存しない形に整えた内容。受け取ったときに、決済手数料など本文に無い値も決済会社の API から取って入れる。投影はこの内容だけから作り、決済会社の API は呼ばないので、流し直しても同じ結果になる
- `external_id`：イベントの対象のサブスクリプション・取引・入金の、決済会社の ID。Stripe では、取引は PaymentIntent の ID `pi_...`

| Stripe のイベント | 種類 | 作るもの |
|---|---|---|
| `customer.subscription.created`・`updated`・`deleted` | `SubscriptionCreated` など | サブスクリプション・ユーザーのプラン |
| `invoice.paid` | `PaymentSucceeded` | 取引・売上（`Sale`）・決済手数料（`Fee`）。メンバーシップは送金（`Transfer`）も |
| `invoice.payment_failed` | `PaymentFailed` | 取引の状態 |
| `charge.refunded` | `RefundIssued` | 返金（`Refund`）・取引の状態 |
| `payout.paid` | `PayoutPaid` | 入金・明細と入金の紐づけ |
| `checkout.session.completed`（単発の決済で支払済みのときだけ） | `PurchaseSucceeded` | 取引・売上（`Sale`）・決済手数料（`Fee`）・送金（`Transfer`）・購入（`Purchase`） |
| `checkout.session.completed` の、送金の無い全体広告の支払 | `PurchaseSucceeded` | 取引・売上（`Sale`）・決済手数料（`Fee`）・全体広告の掲載の開始 |

- 売上を作るのは `invoice.paid` だけにする。`payment_intent.succeeded` からも作ると二重に数えてしまうため
- 0円の請求や、支払の PaymentIntent の無い請求の失敗・返金は、お金が動いていないので記録せず、扱わないイベントとして 200 を返す
- 1つの請求に支払が複数あるときは、`invoice.paid` では支払済み `paid` の、`invoice.payment_failed` では支払中 `open` の支払を取引とする

#### PaymentCustomer
- ユーザーと、決済会社ごとの顧客 ID の対応。Stripe では `cus_...`。取引・サブスクリプションは決済会社 `provider` を持たず、顧客からたどる

#### PaymentSeller
- 商品を売る人と、決済会社ごとの受け取り口座の対応。Stripe では Connect の Express のアカウント `acct_...`。ユーザーと決済会社の組で1つ
- `is_enabled` は、決済会社がその口座での決済を認めているか。Stripe の `charges_enabled`
- 登録 `POST /payment/seller/onboard`・`onboard_seller` は、`Plan.is_paid_content` が真のプランの人だけ。口座が無ければ作り、決済会社の登録の画面の URL を返す。登録が終わるか、URL の期限が切れると決済の画面に戻る
- 状態 `GET /payment/seller`・`get_seller` は、まだ使えない口座のときだけ決済会社から取り直し、使えるようになっていれば `is_enabled` を保存する。Connect の webhook は使わない。今のプランで売れるか `is_available` と、値段に使う通貨 `currency` も返す。通貨は国/地域から決める

#### Product
- 売る物の共通のテーブル。商品のオーナー `owner`・種類 `type` を持つ。行があれば販売中
- 値段は `Price` に、何を売るかは `ProductItem` に分けて持つ。`ProductData` は今の値段を `price`、売る物を `items` に持ち、Product の repository の `bulk_get` が一緒に読む

| 種類 `type` | 売る物 `ProductItem` | 売る物の中身 |
|---|---|---|
| `Hires` | `audio` | `Hires.file` |
| `Blog` | `blog` | `Blog.paid_text` |
| `Comic` | `comic` | 試し読みの先の `ComicPage` |
| `Picture` | `picture` | `PictureImage.image` |
| `Chat` | `chat` | チャットへの参加 |
| `Membership` | `channel` | メンバー限定の投稿 |

- 売っているかは状態 `status`（`ProductStatus`）で表す。販売中 `OnSale` と、止めている `Stopped`。状態を足すときは値を足す。行は消さない
- 有料コンテンツの販売を止めるのは、更新の入力の販売の状態 `sale_status`（`SaleStatus`）を `Stopped` にしたとき。新しく買えなくなり `error.saleClosed`、買った人は今までどおり見られる。買っていない人には有料の部分を見せず、画面は「販売は終わりました」を出す。値段は残るので、もう一度売るときは `OnSale` に戻す。`sale_status` は無料 `Free`・販売中 `OnSale`・止めている `Stopped` の3つで、無料かどうかも値段ではなくこれで決める
- 無料にするのは、`sale_status` を `Free` にしたとき。商品を消すので、買った人がいるとできない `error.saleStopPurchased`。そのときは販売を止める
- メンバーシップは、閉じるときに `Stopped` にする
- 商品のオーナー `owner` は、値段を決め、販売を止める人で、売上も受け取る。User への FK で、空なら MyUs 公式。MyUs 公式の商品はプランだけ
- 名前 `name` は、今はプランだけが使い、プランの名前を入れる。プランの商品は `get_plan_product_data` で種類と名前から引く。プラン以外は空
- 値段を付けられるのは `Plan.is_paid_content` が真のプランで、口座の登録が済んでいる人だけ。メンバーシップは `Plan.is_membership`
- 通貨は、値段を付けたときの投稿者の国/地域から決める。円か米ドルで、ドルはセントで持つ
- 値段は 10 の倍数 `PRICE_UNIT` にする。円は 10 円単位、ドルは 0.10 ドル単位になる。外れると `error.priceUnit`。`domain/payment/product/validation.py` が確かめ、FE も範囲と一緒に確かめる
- 売る物を増やすときは、`ProductType` に値を足し、`utils/functions/map.py` の `product_media_type`・`product_item_type` と、`domain/payment/product/validation.py` の値段の範囲・払い方に1か所ずつ足す。新しい種類の対象なら、`ProductItem` に外部キーを、`ProductItemType` に値を足す。checkout・webhook は変えない
- 買う `POST /payment/product/checkout`・`create_product_checkout`：`Product` があり、売る物が公開中で、自分が売る物でなく、チャットなら販売の締め切りを過ぎておらず、今使える購入が無く、売る人の口座が使えるときだけ決済の画面を作る。Stripe の destination charge で、売上は売る人の口座に送り、MyUs は利用料として値段の 15% `PLATFORM_FEE_RATE` を取る。決済が終わると売る物の詳細に戻る
- 決済の metadata に、`product_code` として `Product` の ulid と、`price_ulid` として今の値段の ulid を入れる。webhook はこの2つで `Product` と `Price` を引いて `Purchase` を作る

#### ProductItem
- 商品に何が含まれるか。対象ごとの外部キー `channel`・`audio`・`blog`・`comic`・`picture`・`chat` を持ち、1行に1つだけ入れる。1つだけ入るかは DB の制約 `ck_product_item_one_object` で守る
- 単品の商品は1行。まとめ売りは複数行にする予定。domain では対象の種類 `object_type`（`ProductItemType`）と `object_id` の組 `ProductItemData` で表す
- 今は単品だけなので、`validate` が1行で、商品の種類に合う対象 `product_item_type` かを確かめる。外れると `error.productItem`
- 商品の種類と対象の ID から商品を探すときは、`FilterOption` の `object_type`・`object_ids` で `ProductItem` をたどる
- 対象を消すときは、先に商品を消す。対象への外部キーは PROTECT

#### Price
- 商品の料金・値段。商品 `product`・払い方 `type`・サブスクの間隔 `interval`・`currency`・`amount`・今の値段か `is_active` を持つ。名前は Stripe の Price に合わせた
- 払い方 `type` は、買い切りの `OneTime` と、サブスクの `Recurring`。`interval` は `Recurring` のときだけ `Month`・`Year` を入れ、`OneTime` では空にする
- 商品の種類ごとの払い方は `domain/payment/product/validation.py` の `price_type` が決める。メンバーシップは `Recurring`、ほかは `OneTime`。外れると `error.priceType`・`error.priceInterval`
- 値段を変えても行を書き換えない。Product の repository の `bulk_save` が、今の値段と違えば前の行を `is_active=False` にし、新しい行を足す。同じなら何もしない。1つの商品で `is_active` が真の行は1つ
- 商品を消すと値段の行も消える

#### PriceExternal
- 値段と、決済会社の Price の ID `external_id` の対応。値段と決済会社の組で1つ、決済会社と ID の組で1つ
- 作るのはサブスクの値段 `Recurring` だけ。買い切りは決済のたびに値段を送るので作らない。買ったあとに値段が替わることがないため
- 値段を保存したときには作らず、最初の決済のときに `get_price_external_id_data` が作る。無ければ決済会社の `create_price` で作って保存し、あればそれを使う。決済会社が落ちていても値段の保存は止まらず、買われない値段の分は作らない
- Stripe では、Product の ID を `prod_` に商品の ulid を付けた形 `stripe_product_id` にして作る。Product の ID を持つテーブルは作らない。名前はメンバーシップならチャンネル名。Price には metadata に `price_ulid` を入れ、作るときの冪等キーも price の ulid にする
- 作れなかったときは、決済の結果を `CheckoutFailedData` にして返す

#### PriceNotice
- 値段が替わったことを、契約の人に知らせた記録。契約 `subscription`・新しい値段 `price`・知らせた日時 `notified_at` を持つ。契約と値段の組で1つ
- 月額の料金・値段を変えたら、Netflix と同じく今の契約者にも新しい値段を当てる。前もって知らせ、値上げは知らせてから30日 `PRICE_NOTICE_DAYS` 後より後の請求から、値下げは次の請求から変える。差し替えは `apply_price_changes`
- 知らせるのは `notify_price_changes`。notifier が1日2回動かす。解約を予約していない加入中か支払の遅れ中の契約で、契約の値段が商品の今の値段と違い、まだ記録が無ければ、メール `registration/email/<言語>/price` を送って記録を残す。メールが送れなければ記録せず、次の回に送り直す
- メールの言語は、ユーザーの国/地域が日本なら日本語、それ以外は英語 `country_locale`。値段の書き方は `price_text`
- メンバーシップは、アプリの通知でも知らせる。送り手はチャンネルの持ち主で、値上げは `PriceUp`、値下げは `PriceDown`。対象は新しい値段 `Price` で、中身にチャンネル名と新しい月額を入れる。押すとチャンネルの持ち主のユーザーページに移る。大事なお知らせなので、通知設定ではオフにできない。プランは送り手のユーザーがいないので、メールだけで知らせる
- 止めた商品 `Stopped` の契約は知らせない。閉じたメンバーシップは、期間の終わりで解約になるため
- 差し替える `apply_price_changes`：notifier が知らせた後に動かす。記録があり、値上げなら知らせてから30日たった契約、値下げなら知らせた後の契約を、決済会社の `change_price` で新しい値段に替える。Stripe は日割りをしない `proration_behavior=none` で、今の期間はもう払ってあるので次の請求から新しい値段になる。冪等キーは契約と新しい値段の組。Stripe の Price はほかのサブスクと同じく `get_price_external_id_data` で引き、無ければ作る。替えたサブスクリプションは集約に通し、`Subscription.PriceChanged.V1` で契約の `price` が替わる
- 解約・プラン変更は今の作りのまま使える。Stripe のスケジュール機能は使わない。使うと、解約とプラン変更もスケジュールの側から行う必要が出るため

#### Purchase
- 誰がどの `Product` を、どの `Price` で、どの取引で買ったか。`Product` と `Price` に FK を PROTECT で張る。買ったかの判定は `Product` で引く。取引で一意。`checkout.session.completed` の反映で作り、返金されたら消す
- どの値段で買ったかは、決済の metadata の `price_ulid` から `get_purchase_price_data` で引く。値段を変えた後に届いた webhook でも、払った値段が残る。`price_ulid` の無い前の webhook は、支払った日時より前に作られた一番新しい値段にする
- 使える期限 `expires_at` が空なら、買ったものはずっと使える。期限を入れるのは、期限つきで売る物だけで、今は有料チャットだけ
- 有料チャットの期限は、webhook で購入を作るときに `get_purchase_expires_at_data` で決める。チャットに期限 `ends_on` があれば、その日の終わり、つまり次の日の0時。期限が無ければ、支払った日時から30日 `CHAT_PURCHASE_DAYS`
- 同じ人が同じ商品を何度も買える。期限が切れたら買い直せる。webhook の二重の反映は、取引ごとに1つの購入で防ぐ
- その人が今使えるかを確かめるとき、つまり `get_purchase_ids_data` に `user_id` を渡したときは、期限が切れていない購入だけを見る。販売をやめる・削除するときの「買った人がいるか」は、期限に関係なく、一度でも買われていれば止める

#### 料金プラン（`myus/domain/payment/plan.py`）
- テーブルではなくコードの定数。Free・Basic・Standard・Premium・Ultimate
- 料金は `Product` に種類 `Plan`・名前をプランの名前にして、`Price` に円で持つ。Free は料金が無いので商品を作らない。FE は `GET /payment/plan` から受け取り、料金を直書きしない
- Stripe の Price は、ほかのサブスクと同じく `PriceExternal` に持つ。プランの決済・変更のときに `get_price_external_id_data` で引き、無ければ作る
- 動画のアップロードの上限 `max_video_size` は `usecase/payment/subscription/convert.py` の `get_video_max_size_data` で取る
- 機能ごとの使える・使えないは、下の表の項目で決める。説明の文にはプランの名前を書かず、この項目を書く

| 項目 | 意味 | Free | Basic | Standard | Premium | Ultimate |
|---|---|---|---|---|---|---|
| `max_ad` | 個別広告の数 | 0 | 1 | 2 | 3 | 4 |
| `max_video_size` | 動画の大きさの上限 | 5GB | 10GB | 20GB | 30GB | 30GB |
| `max_playlist` | プレイリストを作れる数 | 3 | ○ | ○ | ○ | ○ |
| `is_series` | シリーズ | - | ○ | ○ | ○ | ○ |
| `is_ai` | AI 連携 | - | ○ | ○ | ○ | ○ |
| `is_hide_global_ad` | 全体広告を出さない | - | - | ○ | ○ | ○ |
| `is_video_ad_off` | 動画の全体広告を外す | - | - | ○ | ○ | ○ |
| `is_paid_content` | 有料コンテンツ・有料チャットの販売と口座の登録 | - | - | ○ | ○ | ○ |
| `is_long_hires` | 1時間以上のハイレゾ音源 | - | - | - | ○ | ○ |
| `is_high_price` | 高い値段 | - | - | - | ○ | ○ |
| `is_membership` | メンバーシップを開く | - | - | - | ○ | ○ |
| `is_analytics` | アナリティクス | - | - | - | ○ | ○ |

FE のプランの定数 `utils/constants/plan.ts` の `plans` は、プランの画面に出すものだけを持ち、Ultimate を持たない。機能を使えるかは `utils/functions/user.ts` の `hasPlanFeature` で決め、Ultimate は Premium と同じ機能として判定する。

#### Subscription
- 継続課金の状態。顧客・決済会社のサブスクリプション ID・商品・今の値段 `price`・状態・期間を持つ
- 今の値段 `price` は、決済会社の Price の ID `price_external_id` から `PriceExternal` をたどって決める。たどれない前の契約は、商品と契約を始めた日時から `get_subscription_price_data` で決める。集約は値段の ulid `price_ulid` を持ち、投影で `price` にする。`price_ulid` の無い前のイベントでも、投影のときに同じように引き直すので、`reproject` で空にならない
- 料金プランとメンバーシップの両方を持つ。何の契約かは、今の値段 `price` の商品の種類で分かる。売り手は商品のオーナーからたどる
- 料金プランの処理は、`SubscriptionFilterOption` の `product_type` に `Plan` を渡して、プランのサブスクリプションだけを読む。メンバーシップは `Membership` を渡すか、`product_ids` にメンバーシップの商品を渡す。メンバーシップのサブスクリプションは `UserPlan` を変えない
- 集約のイベントの `product_code` は、前のイベントを読むために残す。料金プランはプランの名前、メンバーシップは商品の ulid

サブスクリプションのイベントの反映：

- サブスクリプションのイベントは、まず Subscription 集約に通す。集約は `myus/domain/payment/subscription/` の `state.py`・`event.py`・`decide.py`・`apply.py`、入口は `myus/usecase/payment/subscription/convert.py` の `save_subscription_event_data`
- 集約は決済会社の状態と今の状態を比べて、必要なイベントだけを `es_event` に追記し、追記後の状態を返す
- `Subscription`・`UserPlan` は、この集約の状態から Projector の `project_subscription_data` が同じトランザクションで作る。どの seq まで反映したかを `es_projection_progress` に Projector・集約ごとに1行で保存し、反映済みより進んでいない状態では書かない
- 届く順番の判断は集約だけが行い、`Subscription` は `last_event_at` を比べない。`last_event_at` には集約が最後に受け入れた日時を入れる。画面は今まで通り `Subscription`・`UserPlan` を読む
- 集約の ID は決済会社のサブスクリプションの ID から `stripe:sub_xxx` の形で決めるので、ID を引くためのテーブルは持たない。同じサブスクリプションの最初のイベントが同時に届いても、`es_event` の一意制約でぶつかり、コマンドの再試行で片方にまとまる
- `replay_payment_events` で流し直すと、まだ集約の無いサブスクリプションは古い順に集約が作られ、既にある集約はイベントが増えずに同じ状態から `Subscription`・`UserPlan` を作り直す。既存データの移行もこれで行う

取引のイベントの反映：

- 支払・購入・広告の支払・返金のイベントは、まず Transaction 集約に通す。集約は `myus/domain/payment/transaction/`、入口は `myus/usecase/payment/transaction/convert.py` の `save_captured_transaction_data`・`save_refunded_transaction_data`
- イベントは確定 `Transaction.Captured.V1` と返金 `Transaction.Refunded.V1` の2つ。確定は最初の1回だけ、返金は確定のあとに1回だけ記録する。確定の前に返金が届いたらエラーにし、worker の再試行で確定を待つ
- 確定のイベントには、決済会社の顧客の ID・ユーザーの ulid・サブスクリプションの ID・商品のコード・請求書番号・通貨・支払日時を入れる。サブスクリプションの支払では、そのときの `Subscription` の値段の商品から `product_code` を作り、値段の ulid `price_ulid` も入れる
- `PaymentTransaction` は、集約の状態から Projector の `project_transaction_data` が同じトランザクションで作る。顧客・サブスクリプション・売り手の ID はここで引く。`last_event_at` には集約が最後に受け入れた日時を入れ、比べない
- 支払の失敗の webhook は、取引を変えないのでイベントにしない。ログだけ残す
- 集約の ID は決済会社の PaymentIntent の ID から `stripe:pi_xxx` の形で決める
- 既存の取引は、`replay_payment_events` で流し直すと集約が作られる

入金のイベントの反映：

- 入金のイベントは、まず Payout 集約に通す。集約は `myus/domain/payment/payout/`、入口は `myus/usecase/payment/payout/convert.py` の `save_provider_payout_data`
- イベントは、入金が届いた `Payout.Opened.V1` と、状態・着金日・明細の ID が変わった `Payout.Updated.V1` の2つ。古い事実と、何も変わっていない事実ではイベントを生まない
- 状態は、送金前・送金中の `OpenPayout` と、着金・失敗・取り消しの `ClosedPayout`。Stripe では着金のあとに失敗になることがあるので、`ClosedPayout` からの変化も受け付ける
- `PaymentPayout` は、集約の状態から Projector の `project_payout_data` が同じトランザクションで作る。`last_event_at` には集約が最後に受け入れた日時を入れ、比べない
- 明細を入金に紐付けるのは、Ledger 集約が行う。集約の ID は `stripe:po_xxx`
- 既存の入金は、`replay_payment_events` で流し直すと集約が作られる

帳簿のイベントの反映：

- 売上・決済手数料・送金・返金・送金の取り消しの明細は、Ledger 集約に記帳する。集約は `myus/domain/payment/ledger/`、入口は `myus/usecase/payment/ledger/convert.py` の `save_recorded_ledger_data`
- 集約は決済会社と会計年度ごとの1つで、ID は `stripe:2026` の形。会計年度は日本時間の1月〜12月で、明細の日時で決める
- イベントは、明細1行の記帳 `Ledger.EntryRecorded.V1`、明細を入金に紐付ける `Ledger.PayoutLinked.V1`、年度を閉じる `Ledger.Closed.V1` の3つ
- 同じ明細は2回記帳しない。明細の ID と種類 `txn_xxx:Sale` をキーにする。閉じた年度に記帳しようとするとエラーにし、worker が再試行のあと諦める。入金への紐付けは、閉じた年度にもできる
- 記帳したキーは、同じトランザクションで事実索引 `es_ledger_entry_index` に追記する。`(ledger_id, idempotency_key)` で一意。入金の明細がどの年度の帳簿にあるかを、ここから探す
- 入金が届いたら、`save_linked_ledger_data` が入金の明細の ID を事実索引で探し、見つかった年度の集約ごとに紐付けを記録する
- `PaymentLedgerEntry` は、Projector の `project_ledger_data` が、まだ反映していないイベントを読んで同じトランザクションで作る。取引・入金・受信の記録の ID はここで引く
- 既存の明細は、`replay_payment_events` で流し直すと集約が作られる

料金プランの操作：

- プランの変更 `PUT /payment/subscription`・`change_plan`：Stripe のサブスクリプションの料金を差し替え、Stripe が返したサブスクリプションを集約に通す `Subscription.PriceChanged.V1`。前の `Subscription.PlanChanged.V1` は読むだけで、もう追記しない。すぐに変わり、差額は日割りで次の請求で精算する。Stripe の `proration_behavior=create_prorations`。無料プランへの変更は解約で行う
- 決済の画面は `GET /payment/subscription`・`get_subscription` で今のサブスクリプションが解約予定かどうかと期間の終わりを読み、解約予定なら「〇〇に解約されます」と出して、変更・解約のボタンを隠す
- 解約 `POST /payment/subscription/cancel`・`cancel_subscription`：まず集約に解約の要求 `Subscription.CancellationRequested.V1` を記録し、そのイベントの ID を冪等キーにして Stripe で期間の終わりの解約を予約する。成功したら Stripe から今のサブスクリプションを取り直して同じように集約に通し、`Subscription` を直接書かない。webhook を待たずに `canceled_at` が入るので、2回目の解約は Stripe を呼ばずに止まる
  - Stripe に断られたら `Subscription.CancellationFailed.V1` を記録する。通信に失敗して結果が分からないときは要求を残し、次の解約で同じ冪等キーを使って呼び直すので、Stripe 側で二重にならない
  - 要求や失敗の記録は、届く順番の判断に使う日時 `last_occurred_at` を変えない
- 解約の取り消し `DELETE /payment/subscription/cancel`・`revoke_cancellation`：解約予定のときだけ受け付け、Stripe の期間の終わりの解約の予約を `cancel_at_period_end=false` で外して、Stripe が返したサブスクリプションを集約に通す。集約は、決済会社の側で解約の日時が空に戻ったら `Subscription.CancellationRevoked.V1` を記録する。Stripe のダッシュボードで取り消したときも同じ
- 支払方法の変更 `POST /payment/method`・`create_payment_method_session`：決済会社が用意する画面に送る。Stripe の Billing Portal を、支払方法の変更だけの流れ `payment_method_update` で開く。変更が終わると決済の画面に戻る

#### メンバーシップ
- 月額でチャンネルを応援する仕組み。チャンネルごとに1つで、段は1つだけ。月額は `Product` に種類 `Membership`、売る物 `ProductItem` をチャンネルにして持つ
- 開けるのは `Plan.is_membership` が真のプランで、口座の登録が済んでいるチャンネルの持ち主だけ。足りなければ `error.membershipPlanRequired`
- 月額は 300〜10,000。範囲の外は `error.membershipPriceRange`。通貨の決め方は有料コンテンツと同じ。月額を変えると、これから入る人の月額だけが変わる
- 設定は `POST /payment/membership`・`save_membership`、状態は `GET /payment/membership`・`get_membership` で読む。月額と、持ち主のプランが下がって新しい加入を止めているか `is_closed`、見ている人が加入中か・解約予定か・期間の終わりを返す
- 加入は `POST /payment/membership/checkout`・`create_membership_checkout`。自分のチャンネルでなく、持ち主のプランで開けて、まだ加入しておらず、持ち主の口座が使えるときだけ決済の画面を作る。月ごとの Price は `PriceExternal` のものを使い、無ければ最初の決済のときに作る。有料コンテンツと同じ destination charge で、MyUs は月額の 15% `PLATFORM_FEE_RATE` を取る。決済が終わるとユーザーページに戻る
- 毎月の支払 `invoice.paid` では、売上 `Sale` に加えて、投稿者への送金を `Transfer` で記録する。送金は `PaymentPaidContentData.transfer_balances` で受け取る
- メンバーかどうかは `get_channel_member_data` で判定する。持ち主と、加入中か支払の遅れ中のメンバーシップがある人がメンバー。詳細の `mediaUser.is_member` で返す
- メンバー限定の投稿は、メディアの `is_limited` で印を付ける。6つのメディアすべてで付けられ、有料の部分とは別に判定する
- メンバーでない人にも、一覧と詳細でタイトル・説明・サムネイルは出す。隠すのは中身で、動画の `video`・`convert`、オーディオの `audio`・`lyric`、ブログの `richtext`・`paid_text`、漫画の `pages`、画像の `images`、チャットの `messages`
- 一覧では、見ている人によらず中身を空にする。中身を出すのは詳細だけで、持ち主の管理画面の一覧と詳細は `is_owner` で中身を出す
- メンバー限定のチャットは、`get_chat_joinable_data` でメンバーでない人の投稿・スレッドの読み込み・AI への質問を断る
- メンバー限定で有料のものは、メンバーにだけ売る。購入の `create_product_checkout` はメンバーでない人を `error.membersOnly` で断り、画面もメンバーでない人に購入ボタンを出さない。ハイレゾ音源のダウンロードの `get_hires_url` も、メンバー限定ならメンバーか確かめる
- 持ち主のプランが下がって開けなくなると、新しく加入できなくなる `error.membershipClosed`。今のメンバーは、自分で解約するまで続く
- 解約は `POST /payment/membership/cancel`・`cancel_membership`。料金プランと同じく期間の終わりの解約を予約する。解約の本体は料金プランの解約と同じ `cancel_subscription_data`
- 閉じるのは `DELETE /payment/membership`・`delete_membership`。今のメンバーの契約をすべて期間の終わりの解約にし、商品の状態を `Stopped` にする。商品と値段の行は残すので、今のメンバーは期間の終わりまで見られ、webhook も売る人をたどれる。解約に失敗した契約があれば閉じずに `error.cancelFailed` を返す。解約の本体は退会のときと同じ `cancel_memberships_data`
- 閉じたメンバーシップは、メンバーでない人には開いていないものとして返す `get_membership`。新しく加入できず `error.membershipNotFound`、メンバー限定の投稿も新しく作れない `check_limited_data`
- もう一度開くと `save_membership`、同じ商品の状態を `OnSale` に戻し、月額を決め直せる

#### PaymentTransaction
- 1回の請求・支払の取引。顧客・サブスクリプション・売った投稿者・通貨・税率・状態・支払日・請求書の番号を持つ
- 売った投稿者 `seller` は、有料コンテンツの購入では商品の持ち主、メンバーシップの支払ではサブスクリプションの商品の持ち主を入れる。料金プランと全体広告では空にする。購入は返金で消えるので、返金の明細も取引から投稿者をたどる
- 金額は持たず、明細 `PaymentLedgerEntry` の合計で表す

#### PaymentLedgerEntry
- 帳簿の明細。符号付きの金額と消費税額で1行ずつ追記する。金額・種類は更新・削除せず、あとから変えるのは入金 `payout` の紐づけだけ
- 金額は入金の通貨の円で持つ。Stripe の残高の取引の金額なので、外貨の決済でも帳簿と入金の照合が合う
- `external_id` は Stripe の残高の取引の ID `txn_...`。売上と決済手数料は同じ ID で、種類で分ける

| 種類 | 金額 | 消費税額 |
|---|---|---|
| `Sale`（売上） | ＋ | 税込の金額から `金額 × 10 / 110` を切り捨て |
| `Refund`（返金） | − | `Sale` と同じ式（符号はマイナス） |
| `Fee`（決済手数料） | − | 0（カードの決済手数料は非課税） |
| `Transfer`（投稿者への送金） | − | `Sale` と同じ式（符号はマイナス） |
| `TransferReversal`（返金に伴う送金の取り消し） | ＋ | `Sale` と同じ式（符号はプラス） |

`Sale` と `Transfer` の消費税額を足すと、MyUs の取り分の利用料にかかる消費税額になる。

#### PaymentPayout
- 決済会社から銀行口座への入金。金額・入金日・状態を持ち、通帳との照合に使う。どの明細がこの入金に含まれるかは、明細の `payout` で分かる

`PaymentTransaction`・`PaymentPayout` は、最後に反映したイベントの日時 `last_event_at` を持ち、それより古いイベントが後から届いても反映しない。明細は届いた順に関係なく、まだ無いものだけ追記する。

#### 投稿者への支払
決済の時点で投稿者に送金する Stripe の destination charge の形では、MyUs が決済の主体になり、全額がいったん MyUs に入る。受け取り口座は `PaymentSeller` にある。
- 決済のときに、値段から利用料を引いた額が投稿者の口座に送られる。送金は MyUs の残高の取引として `Transfer` −で記録する。決済手数料は MyUs が払う
- 返金は画面に作らず、運営者が Stripe のダッシュボードで行う。全体広告のキャンセルだけは、広告主が画面から返金を頼める。そのとき「送金を取り消す」と「利用料を返す」を選ぶ。送金の取り消しは `TransferReversal` ＋で記録し、その取引の購入を消すので、買った人は有料部分を読めなくなる
- MyUs の取り分は `Sale + Refund + Fee + Transfer + TransferReversal`。総額のまま残すので、売上を総額・純額のどちらで計上しても集計できる

#### 売上の明細
- 投稿者は、決済の設定の画面で年を選び、自分の売上の明細を CSV でダウンロードできる。口座を登録した人に出し、プランでは絞らない
- `GET /payment/seller/sale?year=2026`・`get_sales`。年の区切りは日本時間。取引の `seller` が自分の `Sale`・`Refund`・`Transfer`・`TransferReversal` を、取引とイベントごとに1行にまとめる
- 列は日時・種類・内容・金額・手数料・売上・通貨。種類は販売か返金、内容はメンバーシップか有料コンテンツ。売上は送金の額の符号を返したもので、手数料は金額から売上を引いた MyUs の利用料
- CSV は FE で作り、Excel で文字化けしないよう BOM を付ける

#### 失敗とやり直し
- 支払のイベントが、対象のサブスクリプションより先に届いたときは、反映を失敗にして、worker が次の回にもう一度反映する。返金が取引より先に届いたときも同じ
- 失敗が30回に達したら反映を諦めて `log.error` を出す。10秒ごとなので約5分。原因を直したら `requeue_payment_events` で戻す
- 顧客・取引・明細・イベントは消せない。帳簿は法律で一定期間残す必要があるので `on_delete=PROTECT` にする

#### 管理コマンド
- `uv run python manage.py process_payment_events`：未反映のイベントを古い順に反映する worker。10秒ごとに繰り返し、`--once` で1回だけ。docker-compose の `myus_worker` で動かす。行をロックしていないので、同時に2つ動かさない
- `uv run python manage.py requeue_payment_events`：反映を諦めたイベントの失敗回数を 0 に戻し、worker がもう一度反映するようにする
- `uv run python manage.py reproject --projector Transaction --confirm`：Projector の進捗を消し、`es_event` にある Transaction の集約から `PaymentTransaction` を上書きする。明細・購入・広告が取引を指しているので、行は消さない。worker を止めてから実行する
- `uv run python manage.py reproject --projector Payout --confirm`：Projector の進捗を消し、`es_event` にある Payout の集約から `PaymentPayout` を上書きする。明細が入金を指しているので、行は消さない。worker を止めてから実行する
- `uv run python manage.py reproject --projector Ledger --confirm`：`PaymentLedgerEntry` と Projector の進捗を消し、`es_event` にある Ledger の集約から作り直す。事実索引は消さない。worker を止めてから実行する
- `uv run python manage.py close_ledger --provider stripe --year 2026 --confirm`：決済会社の会計年度の帳簿を閉じる。閉じた年度には記帳できない。`--confirm` が無いと何もしない
- `uv run python manage.py reproject --projector Subscription --confirm`：`Subscription` と Projector の進捗を消し、`es_event` にある Subscription の集約を最初のイベントの古い順に作り直す。`UserPlan` は状態から上書きする。`--confirm` が無いと何もしない。途中で失敗したら全部元に戻る。worker を止めてから実行する
- `uv run python manage.py replay_payment_events --confirm`：取引・明細・入金・サブスクリプションを消し、`es_event` から作り直してから、反映済みの `PaymentEvent` を古い順に流し直す。まだ集約の無い事実は、ここで集約が作られる。`--confirm` が無いと何もしない。途中で失敗したら全部元に戻る。worker を止めてから実行する
- `uv run python manage.py export_ledger --from 2026-01-01 --to 2026-12-31`：期間の明細を日本時間の CSV で出す。`--to` の日も含む。列は日時・決済会社・種類・金額・消費税額・通貨・取引 ID・請求書番号・入金 ID・入金日
- `uv run python manage.py export_event_schema`：`PaymentEvent` の `content` と集約のイベントの JSON スキーマを `tests/schema_compatibility/payment_event/`・`es_event/` に書き出す。過去のイベントを読めなくなる変更は書き出さない。どの変更が当たるかは [backend.md](backend.md) の「テスト」

#### 別の決済会社を足すとき

1. `myus/utils/enum/payment.py` の `PaymentProvider` に値を足す。DB の `provider` の選択肢も変わるので、マイグレーションを作る
2. `myus/adapter/outbound/payment/<provider>/` に `PaymentInterface` の実装の `provider.py`・`_convert.py` を置く
3. `injectors/module.py` の `provide_payment_providers` の辞書に1行足す
4. `adapter/inbound/payment/router.py` に、その決済会社の webhook の入口を足し、署名を取り出して `verify_webhook(PaymentProvider.XXX, payload, signature)` を呼ぶ。例えば `/payment/webhook/<provider>`
5. キーなどを `config/env.py` と `envs/sample.env` に足す
6. 新しく始める決済をその会社にするなら、`usecase/payment/common.py` の `CHECKOUT_PROVIDER` を変える。ユーザーや契約ごとに選ぶなら、そこを選ぶ処理に置き換える

どの決済会社を使うかは、決済の画面の作成は `CHECKOUT_PROVIDER`、解約は顧客 `PaymentCustomer` の `provider`、webhook は受けたイベントの `provider` で決まる。

## セキュリティ設計

### 認証・認可
- アカウント登録はメールに送ったリンクから行う
- JWT を Cookie で渡す。access は1日、refresh は30日。ログアウトでトークンの `jti` を Redis のキャッシュで失効させる。パスワードを変えると、それまでのトークンは使えなくなる
- パスワードは Django の `validate_password` で確かめ、よくあるパスワードや、ユーザー名に似たものを弾く
- ログイン・メール送信に IP ごとの回数の制限を付ける。ログインはアカウントごとにも失敗の回数で止める。本番は回数を Redis に記録し、プロセスをまたいで数える
- 管理画面は Django admin の `/admin/` だけ
- 本番は HTTP を HTTPS へ転送する `SECURE_SSL_REDIRECT`。HSTS は1時間 `SECURE_HSTS_SECONDS = 3600` で返し、問題なく動いたら1日 → 1週間 → 1年と延ばす。サブドメインの `SECURE_HSTS_INCLUDE_SUBDOMAINS` と `SECURE_HSTS_PRELOAD` は、ドメインの全サブドメインが HTTPS だと確かめるまで入れない。preload は取り消しに数か月かかる
- AI 連携の API キーは暗号にして保存し、画面には末尾の4文字だけを出す

### データ保護
- CSRF：`/api/` への書き込みは `Origin` ヘッダーを `OriginCheckMiddleware` で確かめる
- アップロード：画像は中身のマジックバイトを確かめる。動画・オーディオは ffprobe で形式を調べ、許可した形式だけを変換する。ffmpeg・ffprobe はファイル以外のプロトコルを読まない
- 販売するファイルと漫画のページ・画像は、配信しない保存先に置き、期限付きの署名付き URL でだけ渡す
