# MyUs 設計書

## MyUs の売り

いろんな種類の作品を1か所に置き、そのまま売れる場所。最初の相手は、楽曲・絵・漫画をまたいで作るボカロや同人の投稿者。ほかのサービスとの比べは [research.md](research.md) にある。

- 楽曲・MV・ジャケットの絵・漫画・制作の話を、1つのチャンネルとシリーズにまとめる。カテゴリとハッシュタグの先頭は VOCALOID
- 見せている所でそのまま売る。売る物はハイレゾ音源・試し読み付きの漫画・商用の可否を付けた原寸画像・ブログの有料部分
- 作品は変換せずに渡す。画像は上げたまま保存し、ハイレゾ音源は FLAC のまま売る
- 投稿者の取り分と手数料は [payment.md](payment.md) の「商品の責任の所在」

## データモデルの全体

詳しくは、次の「データモデル詳細」に同じ順で書く。メディアはすべてチャンネルに紐づく。

| 領域 | モデル |
| --- | --- |
| ユーザー | `User`・`UserProfile`（個人情報）・`UserMypage`（公開情報）・`UserCustom`・`UserAi`・`UserNotification`・`UserPlan` |
| チャンネル | `Channel`。1人のユーザーが複数持ち、`is_default` が最初のチャンネル |
| メディア | `Video`・`Audio`（`Hires`）・`Blog`・`Comic`（`ComicPage`）・`Picture`（`PictureImage`）・`Chat` |
| まとめる・つなぐ | `Series`（`SeriesMedia`）・`Playlist`（`PlaylistAudio`）・`MediaRelation` |
| やりとり | `Like`・`Comment`・`Message`（`MessageReaction`・`MessagePoll`・`MessagePollOption`・`MessagePollVote`）・`Quip`（`QuipImage`・`QuipNote`・`QuipHashtag`・`QuipRepost`・`QuipBookmark`）・`Follow`・`Subscribe`・`WatchLater`・`WatchHistory`・`Notification` |
| 決済 | `PaymentEvent`・`PaymentCustomer`・`Subscription`・`PaymentTransaction`・`PaymentLedgerEntry`・`Purchase`・`Product`・`ProductItem`・`Price`・`PriceExternal`・`PriceNotice`・`PaymentSeller`・`PaymentPayout`。詳しくは [payment.md](payment.md) |
| イベントソーシング | `EsEvent`・`EsOutbox`（集約のイベント）・`EsProjectionProgress`（Projector が反映した位置）・`EsLedgerEntryIndex`（帳簿の二重記帳を防ぐ索引） |
| マスター・その他 | `Category`・`Hashtag`・`MediaHashtag`・`NgWord`・`SearchTag`・`AccessLog`・`ViewLog`・`AdvertiseLog`・`AdvertiseShare`・`AdvertiseShareChannel`・`Analytics`・`AnalyticsDaily`・`AnalyticsViewer`・`AnalyticsAiHistory`・`Advertise` |

- 料金プランはテーブルではなく `myus/domain/payment/plan.py` の定数
- `Product` は売る物の種類を表す。種類はブログの有料部分・ハイレゾ音源・漫画・画像の原寸・チャット・メンバーシップ。`Price` に値段、`Purchase` に誰が何を買ったかを持つ
- 買った作品の一覧は `GET /payment/purchase`・`get_purchases` で、自分が買った作品だけを新しい順に返す。ブログ・ハイレゾ音源・漫画・画像の原寸・チャットで、メンバーシップとプランは入れない。作品の種類・`ulid`・タイトル・サムネイル・買ったときの値段・期限・購入日時・チャンネルを持つ。期限があるのはチャットだけ
- 買われた作品の一覧は `GET /payment/seller/purchase`・`get_seller_purchases` で、自分の作品が買われた分だけを新しい順に返す。購入した人の名前は返さない。作品の種類・`ulid`・タイトル・サムネイル・値段・手数料・売上・購入日時を持つ。値段と売上は台帳の `SALE` と `TRANSFER` から数え、手数料は値段から売上を引いた額
- メンバーシップの一覧は 2 つ。入っているチャンネルは `GET /payment/membership/join`・`get_membership_joins` で、加入中のメンバーシップを新しい順に返す。チャンネル・月額・加入日時・次の更新日・解約済みかを持つ。自分のチャンネルのメンバーは `GET /payment/membership/member`・`get_membership_members` で、加入日時・加入の月数・解約済みかだけを返し、メンバーの名前は返さない。どちらも、解約済みで期間が残っているメンバーシップを含む
- 画面は管理画面の `/manage/purchase`。タイトルの横のタブで「購入」「販売」「広告収益」「メンバーシップ」を切り替える。「販売」「広告収益」は口座を登録した人にだけ出る。「購入」はタイトルで検索し、メディアの種類で絞り込み、タイトル・値段・期限・購入日時の列で並び替える。オーディオと画像は DL の列から zip でダウンロードできる。「販売」は作品ごとにまとめ、タイトルで検索し、種類で絞り込む。チャンネルが2つ以上あれば、チャンネルでも絞り込める。「メンバーシップ」は入っているチャンネルを並べ、チャンネル名で検索する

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
- 動画の再生バーの色 `bar_color`。初めは青。MyUs の色は並びの下
- オーディオの再生バーの色 `audio_bar_color`。初めは MyUs グラデーション。並びも MyUs の色が上
- オーディオのプレーヤーの色 `player_color`
- 全体広告を出すか `is_ad_shown`。初めは出す。出さないにできるのは `Plan.is_hide_global_ad` が真のプランだけ。出さないにすると、動画の前の広告を飛ばし、そのほかの全体広告は小さく表示する。チャットの詳しい画面では、全体広告を閉じて始める
- 検索タグを表示するか `is_search_tag_shown`。初めは表示する。止めると、ヘッダーの下の検索タグの帯を出さず、画面の中身がその分広がる
- 視聴履歴を記録するか `is_history_saved`。初めは記録する。止めると `WatchHistory` と、アナリティクスの新しい視聴者とリピーターに貯めない
- AI 連携。ユーザーが自分の API キーを入れ、Gemini・OpenAI・Claude の3社とも同時に連携できる。キーは会社ごとに `UserAi` の1行に、暗号にして `encrypted_key` に持ち、画面には末尾の4文字 `key_suffix` だけを出す。`UserCustom.ai_provider` が既定の AI で、連携した会社のどれかを指す。最初に連携した会社が既定になり、既定の会社の連携を解除すると、残った会社の最初のものが既定になる。連携は `PUT /setting/custom/ai`、やめるのは `DELETE /setting/custom/ai?provider=`、既定は `PUT /setting/custom` の `ai_provider`。チャットの質問・アナリティクスの解析・ブログのエディタの各 API は、`provider` を受けて使う AI を決める。`null` か省略のときは既定の AI。`GET /user/me` は既定 `ai_provider` と連携した会社の一覧 `ai_providers` を返し、画面では2社以上のときだけ `widgets/AiProviderSelect` で選べる

#### UserNotification
- 通知音の範囲 `sound_mode`。`SoundMode` から1つ選び、初めは鳴らさない。後ろのものほど鳴る範囲が広い。`Off` 鳴らさない → `Mention` 自分へのメンションだけ → `Notification` すぐ届く自分あての通知のうち、オンにしているもの → `All` 加えて、開いているチャットのほかの人のメッセージ全部。鳴らす場面を増やすときは、列を足さずに選択肢を足す。通知設定の画面とチャットの上の欄のどちらでも変えられる。`GET /user/me` でも返す
- メディアタイプ別通知設定
- アクション別通知設定

#### UserPlan
- 料金プラン情報。決済会社の顧客 ID・サブスクリプションは `PaymentCustomer`・`Subscription` に持つ
- 支払状態
- プラン開始/終了日

#### 垢バン
運営者が、管理画面で `User.banned_at` を入れると、次のようになる。

- **すぐ**：ログインできない。その人の作品の購入 `error.saleClosed` と、チャンネルのメンバーへの加入 `error.membershipClosed` を止める。作品の `product.status` は `Stopped` で返し、画面に「販売は終わりました」と出す
- **次の定期実行**：`cancel_banned_contracts` が、本人の料金プランと加入中のメンバーシップ、その人のチャンネルのメンバーの契約を、期間の終わりで解約する。返金はしない。失敗した契約は次の回にやり直す。notifier が1日2回動かす
- **30日後** `BAN_VISIBLE_DAYS`：作品・ユーザーページ・シリーズ・プレイリスト・Quip・広告が見えなくなる
- 違反した作品は、運営者が管理画面で `is_published` を外し、すぐに隠す
- 買った人への返金は、問い合わせを受けて運営者が決め、Stripe のダッシュボードで行う
- 他の人の作品に書いたコメントとチャットのメッセージ、フォローの一覧の名前は残る
- `banned_at` を空に戻すと、表示と販売は戻る。ログインは `is_active` も戻す。解約の予約は戻らない

### チャンネルシステム

#### Channel
1人のユーザーが複数のチャンネルを持ち、各チャンネルにメディアを投稿する。

- **owner**: チャンネル所有者
- **ulid**: ユニーク識別子
- **avatar**: チャンネルアバター画像
- **name**: チャンネル名
- **description**: チャンネル説明
- **subscriber_count**: 登録者数
- **is_default**: デフォルトチャンネルフラグ。使い方は下の「チャンネルの利用フロー」
- **archived_at**: アーカイブした日時。空なら公開中
  - アーカイブは、チャンネルを消さずにほかの人から隠す。`PUT /channel/{ulid}/archive`・`archive_user_channel` で、アーカイブと解除を切り替える
  - アーカイブすると、ユーザーページのチャンネル・登録中のチャンネルの一覧と、作品の一覧・検索・詳細から外す。作品は、メディアの `FilterOption` の `is_published` が真のときに、チャンネルがアーカイブされていないものだけにする。持ち主は管理画面で今までどおり見られる
  - 最初のチャンネルはアーカイブできない `error.channelArchiveDefault`。メンバーシップを開いているとアーカイブできない `error.channelArchiveMembership`。先に閉じる
  - 有料の作品を買った人の扱いは、作品を非公開にしたときと同じ
- **created_at/updated_at**: 作成/更新日時

#### チャンネルの利用フロー
1. アカウント登録時にデフォルトチャンネルが自動作成される
2. メディア投稿時、チャンネルの指定が無ければユーザーのデフォルトチャンネル `is_default=True` を使う
3. メディアはチャンネルに紐づいて作成される
4. メディア一覧・詳細では `channel.owner` から作者情報を取得

### メディアコンテンツ

#### 共通機能（MediaModel）
- **channel**: 所属チャンネル
- **ulid**: ユニーク識別子
- タイトル、説明文
- カテゴリ、ハッシュタグ。ハッシュタグは `MediaHashtag` で1作品20個まで
- いいね機能。`Like`
- 閲覧数カウント
- メンバー限定 `is_limited`。[payment.md](payment.md) の「メンバーシップ」
- 公開/非公開設定
- 公開日時。公開中は、公開にしていて公開日時を過ぎたもの
  - 作るときと、まだ公開日時を過ぎていないときの編集では、今日より前の日付を `error.publishedAtPast` にする。今日の日付なら、時刻が過ぎていてもそのまま保存する
  - 公開日時を過ぎたら、公開日時だけ変えられない。違う日時が送られたら `error.publishedAtPassed` にする。題名・説明・公開と非公開の切りかえは変えられる
- 作成/更新日時
- 検索対応

#### 一覧の並び

- 並び替えは「新しい」「おすすめ」「急上昇」。実装は `adapter/outbound/db/media/common.py` の `sort_queryset`・`score_expression`。倍率などの数値は同じファイルの定数で、使いながら調整する
- 「おすすめ」の元のスコアは、閲覧数といいね数から出す。ログインしている人には、登録しているチャンネルの作品を2倍にする
- 「おすすめ」は、ログインしている人に好みの倍率を掛ける。`WatchHistory` と `Like` のうち、直近30日の同じメディアの種類の分だけを使う
  - 見たりいいねしたりした作品と同じカテゴリの作品を最大1.5倍、同じハッシュタグの作品を最大1.5倍にする。2つは掛け合わせる。同じカテゴリ・ハッシュタグに複数の手がかりがあるときは、強いほうを使う
  - 強さは、動画とオーディオは見た秒数で決め、0秒が0、60秒以上が1。ブログ・漫画・画像・チャットは開いただけで1
  - いいねの強さは、直近7日が1で、30日目に向けて0.5まで下がる
  - もう見た作品は0.5倍にする
- 「急上昇」は、`AnalyticsDaily` の直近7日の閲覧 + いいね × 10 + コメント × 5 を、前の7日と比べた伸びで並べる。いいねの取り消しは同じ重みで引く。前の7日が0のときは直近の値をそのまま使う。直近7日の閲覧が10未満の作品は出さない

#### 購入ランキング

- `GET /api/media/ranking` は、オーディオ・ブログ・漫画・画像を、購入の件数が多い順に50件まで返す。実装は `usecase/media/core.py` の `get_ranking`
- 画面は `/menu/ranking`。横のメニューから開き、メディアと期間を切り替える。最初は週間
- 期間は、決済の日時が直近の7日・30日・365日
- 返金した購入、非公開の作品、停止か退会をした投稿者の作品は除く

#### 詳細の並び

- チャット以外の詳細は、広告・シリーズ・一覧を作品の横の一番上から並べる。幅は 400px
- 「共有」の右のアイコン `widgets/Button/MediaAside` で、作品の下に移す・戻す。ブログは記事のタイトルの右にも置く。選んだ形はブラウザに保存し、作品の種類で分けない。`useMediaAside`
- 作品の下に移しても、作品の高さは横に並べたときと同じにし、横にだけ広げる。左の列の幅を `--media-width` で渡し、動画・オーディオ・漫画・画像が使う
- 切り替えは View Transitions で 0.3 秒かけて動かす。対応していないブラウザと、動きを減らす設定では、すぐに切り替える
- 画面の幅が 960px 以下のときと、シアターモードでは、いつも作品の下に置き、アイコンを出さない
- ブログは、横に並べている間と、画面の幅が 960px 以下のときは、目次 `widgets/Toc` の代わりに、上に付く目次のバー `widgets/Toc/Bar` を出す。バーの幅と左右の余白は本文の枠にそろえ、本文が終わったら消す。本文に見出しがないときは、目次もバーも出さない
- 「内容」の一番下に、カテゴリ・公開範囲・公開日時を並べる。どの作品でも同じ項目にし、作品の種類だけの項目は入れない。公開範囲は `is_limited` で「全員」か「メンバー限定」。チャットの「詳細」の欄も同じ

#### アイコン

- ユーザーとチャンネルのアイコンは、撮った場所などの情報を消し、360×360 を覆う大きさに縮めて保存する。それより小さい画像と動く画像は大きさを変えない

#### バナーと広告の画像

- バナーは長い辺を 1920 に、広告の画像は 960×540 を覆う大きさに縮めて保存し、撮った場所などの情報も消す。それより小さい画像と動く画像は大きさを変えない

#### サムネイル

- 作品のサムネイルを保存するとき、一覧に出す小さいサムネイルも同じ場所に `{名前}_small.webp` で置く。640×360 を覆う大きさに縮めた、画質 80 の WebP。元より大きくはしない。動く画像は最初の1枚にする
- 一覧・詳細の下の一覧・管理の表など、小さく出す所は `create_thumbnail_url` で小さいサムネイルを渡す。詳細の大きい画像・編集の画面・OGP は `create_url` でサムネイル本体を渡す
- 編集の画面のページと販売する画像の一覧は、ミニ画像を出す。プレビューは元の画像を出す
- 作品のサムネイル本体は、撮った場所などの情報を消し、長い辺を 1280 に縮めて保存する。1280 より小さい画像と動く画像は大きさを変えない
- 漫画のページと販売する画像にも、詳細の下に並べるミニ画像を `{名前}_small.webp` で置く。144×81 を覆う大きさにし、元と同じ非公開の保存先に入れる
- DB には持たず、場所は `thumbnail_path` で元のパスから決める。元の画像を消すときは `delete_thumbnails` で一緒に消す

#### Video（動画）

##### 基本

- 動画ファイル、変換済みファイル
- サムネイル画像
- 変換の状態 `encode_status`。`Encoding`・`Done`・`Failed`
- 種類 `type`。`Normal`・`Live`・`Short`。作るときに決め、編集では変えない

##### ショート

- 高さが幅より大きく、180秒までの動画だけを受け付ける。`domain/media/video/validation.py` の `validate_short` が、回転を反映した大きさと長さを ffprobe の結果で確かめる。だめなら上げたファイルを消して `error.shortPortraitRequired`・`error.shortDurationLimit`
- サムネイルの小さい画像は 360×640 を覆う大きさにする
- 共有するリンクは `/media/video/{ulid}` にする。OGP とリンクのカードがこの形を読むため
- 一覧 `/media/video?type=Short` は、通常の動画と同じ大きさのカードで並べる。縦長のサムネイルと動画は比率を保ち、左右を黒くする
- 詳細 `/media/video/{ulid}` はタイトルを出さず、`components/pages/media/video/Short/` で1本ずつ縦に並べる。開いた1本から始め、一覧の同じページの続きを出す。一覧の `search`・`sort`・`page` は URL で引き継ぐ
- 詳細は、画面に6割以上入った1本だけを再生する。見えている1本に URL を合わせ、閲覧はそのときに1回数える
- シリーズに入っているショートは、再生ボタンの隣に前へ・次へを出す。押すと同じ場所の動画がシリーズの前後に入れ替わる。上下に送る先は変わらない
- 消音で始める。音を出したあと、ブラウザが音ありの自動再生を止めたら、消音に戻して再生を続ける
- 全体広告は前にも途中にも流さない

##### ライブ

- 設定 `LIVE_ENABLED` がオフの間は、画面に出さず API も受け付けない。料金プランとユーザーガイドにも出さない。手元はオン、本番はオフ
- Premium 以上の人が作れる。動画のファイルは上げず、開始予定を決める。メンバー限定にもできる
- 配信は `live`、動画とのつながりは中間テーブル `video_live` に持つ。`live` はチャンネルを直接持ち、動画を知らない
- 配信は Amazon IVS。配信する人は、動画の管理の画面に出る URL と配信キーを配信ソフトに入れる
- 上限は1人あたり月に配信5時間・視聴の合計30時間。画質は短い辺が 720 まで
- `watch_lives` が30秒ごとに開始と終了を調べる。上限を超えた・720p を超えた・プランが外れた・垢バン・管理画面で `stopped_at` を入れた配信は止める
- 切れても60秒以内につなぎ直せば続き、超えると終了になる。終了した配信は再開できない
- 配信中のコメントは、開いている人にすぐ届く。返信はすぐには届かない
- 終了後は録画を保存先に写して、同じ動画のアーカイブにし、IVS のチャンネルを消す
- 再生は IVS の署名した URL を使う。遅れは5秒前後

##### 全体広告

- 全体広告は通常の動画だけに流す。本編の前に1本と、再生10分ごとに1本流す。途中の広告は、プレーヤーが本編を止めて上に重ね、終わるか飛ばすと続きから再生する。終わりまで10秒を切った所では流さない

##### 再生

- 詳細のプレーヤーは video.js 10 の `@videojs/react` で組み、部品は `widgets/Video/` に置く。本番の HLS は MPEG-TS で、再生には `HlsJsVideo` を使う
- 一覧のカードは `<video>` をそのまま使い、カーソルを乗せたら音を消して再生し、外したら最初に戻す
- 詳細のプレーヤーの操作
  - シリーズに通常の動画が2本以上あるときは、再生ボタンの横に前へ・次へのボタンを出す。10秒の移動は、キーと画面の左右のダブルクリックで行う。秒数は `SKIP_SECONDS`
  - 設定のメニューで速度と画質を選ぶ。速度は 0.5〜2 倍、画質は HLS のときだけ出す
  - キーボードは、プレーヤーを押してから使う。キーは features.md の[ショートカット](features.md#ショートカット)
  - 画面の左右をダブルクリック、スマホではダブルタップで10秒戻す・送る
  - ボタンにカーソルを乗せると、何のボタンかとキーを出す
  - ピクチャーインピクチャーのボタンを出す。AirPlay は Safari で近くに端末があるときだけボタンが出る
  - 進み具合のバーにカーソルを乗せると、その位置の時刻と場面の画像を出す。画像を読み込めない動画は時刻だけ
  - 画面の幅が 960px より広いときは、動画の幅を、横の並びの左の列に合わせる。高さは幅から 16:9 で決まる。それより狭い PC の画面では、高さを画面の高さの 60% までにする
  - シアターモード。サイドバーを残したまま、動画の高さを画面の高さの 75% に広げる
- 続きから再生：見た位置を5秒ごとと一時停止のときにブラウザに保存し、次に開いたときに自動で続きから再生する。10秒より前と、終わりの10秒は保存しない。最後まで見たら消す。保存は動画50本まで。保存する関数は `utils/functions/media/video.ts` にある
- ピクチャーインピクチャーで続ける：再生中に詳細から別のページに移ると、同じ位置からピクチャーインピクチャーで再生を続ける。詳細のプレーヤーが消えるときに URL と位置を `VideoPipProvider` に渡し、レイアウトの `widgets/VideoPip` が見えない `<video>` で鳴らす。止めてから移ったとき・動画の詳細に移ったときは出さない。閉じたら終わり、タブに戻すとその動画の詳細に移る。どちらも見た位置を保存する。ブラウザが許さないときは出さずに終える

##### アップロード

- 動画のファイルは API を通さず、ブラウザから保存先に分けて直接上げる
- 本番は S3 のマルチパートのアップロード。開発は、DEBUG のときだけの `upload_part` が `MEDIA_ROOT/.multipart/` に部分を受け取り、作成と編集のときにつなげる
- 処理は `utils/functions/file.py` の `start_multipart_upload` などで、`S3Storage` かどうかで分ける
- 途中でやめた分割は、S3 の設定で7日で消える
- 手順
  1. `POST /media/video/upload`：持ち主・拡張子と、大きさがプランの上限を超えないかを確かめ、分割のアップロードを始める。保存先と ID を署名した札 `token`・1つの大きさ・数を返す
  2. `POST /media/video/upload/part`：番号ごとに、1時間だけ使える PUT の URL を返す。FE は送る直前に10個ずつ取る
  3. FE の `useVideoUpload` が 100MB ずつ3つ並べて PUT する。送った量をボタンに出す
  4. 作成と編集の API には、ファイルの代わりに札を `video_upload` で渡す。ほかの確かめのあと、札の持ち主を確かめ、保存先に届いた部分を調べてつなげ、本当の大きさと ffprobe で中身を確かめる。だめなら消して `error.fileTooLarge`・`error.fileTypeInvalid`

##### 変換

- 動画は変換前の `Encoding` のまま保存し、worker の `encode_videos` が古い順に ffmpeg で HLS に変換する。docker-compose では `myus_encoder` で動かす
- 処理は `utils/functions/convert/video_encoding.py` の `convert_video_first`・`convert_video_rest`
- 保存先は `videos/video/channel_{チャンネル}/{名前}/` で、動画ごとに分ける。元の動画と変換後のファイル、ライブのアーカイブを同じディレクトリに置く
- 1つの画質の変換の時間切れは、動画の長さの10倍で、短くても10分
- 画質の名前は短い辺の長さで、480p は縦長の動画では幅が 480。回転を反映した向きのまま変換する
- 変換後は 8bit の 4:2:0 にそろえる。HDR の動画（HLG・PQ）は SDR に変換する
- 変換は次の2段に分ける
  1. 先に 480p だけを HLS に変換し、そのプレイリスト `{名前}_480p.m3u8` を `video` に入れて `Upgrading` にする
     - 元の動画が 480p より小さいときは、一番低い画質を使う
     - 一覧のプレビューの `{名前}_convert.mp4` は、この HLS をエンコードし直さずに MP4 にまとめて作る
     - 続けて3回失敗したら壊れたファイルとみなして `Failed` にし、それ以上は試さない
  2. `Encoding` の動画が無いときに、`upgrade_videos` が `Upgrading` の動画を古い順に処理する
     - 元の動画は、`video` と同じ名前で始まり `_` の付かないファイルを `original_video_path` で探す
     - 残りの画質を変換し、全部の画質をまとめた `{名前}_master.m3u8` と場面の画像を上げて、`video` をマスタープレイリストに替えて `Done` にする。替えたら、元の動画を保存先から消す
     - 失敗したときは 480p のまま `Done` にし、元の動画は残す
     - 元の動画を1回だけデコードして `split` で分け、残りの画質と場面の画像を1回の ffmpeg で作る
     - GPU を使うときだけは、画質ごとに変換し、場面の画像は `create_scene_file` で作る

##### 変換の状態の出し方

- 公開の一覧・詳細には `Upgrading` と `Done` の動画を出す
- 管理画面の一覧では、`Upgrading` を「完了（高画質を変換中）」と出す
- `Failed` の動画は、管理画面の一覧に「変換に失敗しました」と出す。編集で動画のファイルを上げ直すと `Encoding` に戻り、失敗した前の動画のファイルは消す

##### 場面の画像

- 進み具合のバーの上に出す
- 一定の間隔で場面を取り、160×90 の画像を横10列に並べた1枚の JPEG にして、動画と同じ場所に `{名前}_scene.jpg` で置く
- 場面は100枚までで、間隔は動画の長さを100で割って切り上げた秒数、短い動画は1秒
- DB には持たず、FE が動画の URL から画像の場所を、動画の長さから間隔を決める。間隔の決め方を変えるときは FE の `utils/functions/media/video.ts` の `sceneInterval` も合わせる
- 作れなかったときは変換を止めず、画像なしで終える

#### Audio（オーディオ）

##### 基本

- オーディオファイル。編集画面で差し替えられ、差し替えたときは楽曲の大きさも測り直し、前のファイルは消す。ハイレゾ音源も、差し替えたら前のファイルを消す
- 変換の状態 `encode_status`。`Encoding`・`Done`・`Failed`・`LowBitRate`
- ジャケット画像。無ければチャンネルのアバターを出す

##### 変換

- 変換前の `Encoding` のまま保存し、動画と同じ worker の `encode_videos` が古い順に処理する。処理は `utils/functions/convert/audio_converter.py`
  - ffprobe で音声の形式とビットレートを読み、MP3 への変換と音の大きさの測定をして `Done` にする
  - 続けて3回失敗したら `Failed` にする。編集でファイルを差し替えると `Encoding` に戻る。変換の途中で差し替えられたら、前のファイルの結果は捨て、新しいファイルを変換する
  - 公開の一覧・詳細には `Done` のオーディオだけを出す。`Failed` のオーディオは管理画面の一覧に「変換に失敗しました」と出す
  - MP3 は変換せずにそのまま使う
  - MP3 以外は、WAV・FLAC・AAC・Ogg などどれも、320kbps の MP3 に変換する。`Done` に保存できたら元のファイルは消す。`Failed` のときは、動画と同じく元のファイルを残す
  - WAV・AIFF の `pcm_*`・FLAC のように音を削らない形式を除き、ビットレートが 180kbps `MIN_BIT_RATE` より低いものは、リトライせずに `LowBitRate` にし、管理画面の一覧に上げ直すよう出す。元のファイルは `Failed` と同じく残す

##### 音量

- 楽曲ごとの音の大きさの違いをならす。アップロードのときに ffmpeg の loudnorm で大きさ LUFS を測り、-14 LUFS より大きい楽曲だけ、その差を dB で `gain` に入れる。範囲は 0〜-20。再生するときは、音量にその分を掛けて下げる。`utils/functions/media/common.ts` の `gainVolume`。ファイルは書き換えない。小さい楽曲を上げることはしない

##### 再生と歌詞

- 再生時間は DB に持たない。一覧のカードにカーソルを乗せたとき・再生したときに、ブラウザが楽曲の情報の metadata だけを読んで出す。再生中の楽曲のカードは出したままにする
- 再生の速度は 0.25・0.5・0.75・0.9・1・1.25・1.5・1.75・2 倍から選ぶ。バーの真ん中が 1 倍。プレイリストのパネルで選び、楽曲やページを移っても同じ速度で流し、再読み込みすると 1 倍に戻る。`parts/SpeedControl`
- 一覧のカードのジャケットを押すと、画面の下のミニプレイヤーで再生する。ページを移っても再生を続け、楽曲が終わったら同じ一覧の次の楽曲に進む。`AudioPlayerProvider`・`widgets/MiniPlayer`
- メンバー限定の楽曲は、メンバーと投稿者だけが一覧から再生できる。ほかの人はジャケットを押せず、下の部分から詳細へ移る。詳細の下の一覧も同じで、ジャケットを押すと再生し、右の文字を押すと詳細へ移る
- 詳細画面にはプレイヤーを置かず、ジャケットの下の再生ボタンでミニプレイヤーに流す。ジャケットを押すと拡大して見られる。詳細を開いただけでは再生しない。再生中はボタンが一時停止になる。ボタンの色は、設定のオーディオのプレイヤーの色に合わせる。URL に `?t=` があれば、その位置から再生する。シリーズの楽曲は、ミニプレイヤーの前と次でシリーズの前後の楽曲に移り、終わると次に進む。再生中の楽曲の詳細を開いていれば、画面も移った先の詳細になる
- ミニプレイヤーの楽曲のタイトルが入りきらないときは、横に流す
- ミニプレイヤーのプレイリストのボタンで、自分のプレイリストと再生中の楽曲の順番のパネルを開く。プレイリストを選ぶと先頭から再生し、「すべてのプレイリスト」を選ぶと全部の楽曲を続けて再生する。プレイリストの外の楽曲を再生しているときは、ボタンとパネルで分かるようにする。`widgets/MiniPlayer/Playlist`
- 詳細のジャケットの下と、一覧のカードにカーソルを乗せると出る「＋」から、プレイリストに足す。その場で新しいプレイリストも作れる。`widgets/PlaylistAdd`
- 歌詞テキスト。行の頭に LRC の書き方の時刻 `[mm:ss.xx]` があれば、詳細画面でその楽曲を再生している間、今の行を光らせて自動でスクロールする。行を押すとそこから再生する。時刻が無ければそのまま出す。歌詞はジャケットの右に出し、歌詞の欄を広げられる。`widgets/Lyric`・`utils/functions/media/audio.ts`
- 時刻は、オーディオの作成・編集画面の「歌詞の時刻を付ける」のモーダル `pages/manage/audio/LyricEditor` で、楽曲を再生しながら行ごとに記録できる。歌詞と時刻もその場で直せ、±0.1 秒の調整・同期の見え方の確認ができる。「反映する」で歌詞の欄に戻し、フォームの保存で保存する。作成画面では選んだオーディオファイルをそのまま再生する

##### ハイレゾ音源の販売

- 再生用のオーディオとは別に、販売用の FLAC を作成・編集画面で上げると、その楽曲が有料の販売データ `Hires` になる
- 音質は 24bit で、サンプリングレートは 48kHz〜192kHz。アップロードのときに ffprobe で読んで保存し、決まりは `domain/media/audio/validation.py` の `validate_hires` が保存の前に確かめる
- ハイレゾ音源はオーディオの集約の中に置く。`AudioData.hires: HiresData | None`。オーディオの Repository が一緒に取り、`bulk_save` でハイレゾ音源の作成・更新・削除まで行う。`hires` を `None` にして保存すると、ハイレゾ音源の行も消える
- 長さが1時間以上のハイレゾ音源を投稿できるのは `Plan.is_long_hires` が真のプランだけ。アップロードのときに ffprobe で長さを読み、`HIRES_LONG_SECONDS` 以上でプランが足りなければ `error.hiresLongPlanRequired` にする。長さは保存しない。プランを下げても、上げてあるハイレゾ音源はそのまま売れる
- 購入した人がいるときに外せないのは、ハイレゾ音源と楽曲。[payment.md](payment.md) の「Product」の共通の決まり
- ファイルは変換せずに、公開しない置き場 `STORAGES["private"]` に置く。開発は `myus/private`、本番は別の S3 のバケット
- 詳細 `GET /media/audio/{ulid}` は、`hires` にサンプリングレートとビット深度を返し、売っていなければ null。ファイルの場所は返さない
- 再生 `GET /media/audio/{ulid}/hires`・`get_hires_url`：確かめることはダウンロードと同じで、1時間 `HIRES_STREAM_EXPIRE` だけ使える再生用の URL を返す。FLAC は変換せずに流す
- ダウンロード `GET /media/audio/{ulid}/hires/download`・`get_hires_url`：投稿者と購入した人にだけ、FLAC とジャケットをまとめた zip の、5分 `PRIVATE_URL_EXPIRE` だけ使える URL を返す。購入していなければ `error.hiresNotPurchased`
- 作成・編集画面は `widgets/SaleInput` の中に FLAC の入力 `pages/manage/audio/HiresFile` を置き、`POST /media/audio`・`PUT /media/audio/{ulid}` に `price` と `hires`（編集は `sale_status` も）を送る。作成は `price` が 1 以上のとき `hires` が必須。編集で `sale_status` を `Free` にすると、ハイレゾ音源の行と `Product` を消す。購入した人がいるときは `error.saleStopPurchased`
- FE は FLAC の先頭の STREAMINFO を読んで、24bit・48kHz〜192kHz かと値段の範囲を確かめてから送る。`utils/functions/media/audio.ts` の `flacHires`・`hiresError`。送信のタイムアウトは30分 `LARGE_UPLOAD_TIMEOUT_MS`。プランが足りないときや口座が無いときは切り替えを押せなくし、案内 `widgets/PlanHint` を出す
- 詳細画面：再生ボタンの行に HR のボタンを出す。投稿者と購入した人は、押すと標準とハイレゾが切り替わり、隣のダウンロードのボタンから zip を落とせる。ほかの人には HR のボタンを押せない形で出し、再生の欄の下に購入の枠 `widgets/Paywall` を出す
- 一覧 `GET /media/audio/hires`・`get_hires_ulids`：自分の楽曲と購入した楽曲のうち、ハイレゾ音源があるものの ulid を返す。ミニプレイヤーとプレイリストはこれで聴ける楽曲を決める
- 投稿者と購入した人は、ミニプレイヤーではじめからハイレゾで再生する。プレイリストのボタンの右の HR のボタンで標準に切り替え、選んだ音質はブラウザに覚える。ハイレゾで聴けない楽曲では、ボタンを薄くして押せなくする。切り替えは同じ位置から続ける。URL が使えなくなったら取り直し、続けて失敗したら標準で再生する
- プレイリストのページとミニプレイヤーのパネルは、「ALL」と「HR」で絞り込む。絞り込むと、流れる楽曲もハイレゾで聴けるものだけになる。パネルでは、ハイレゾで再生中の楽曲の印が光る
- 本番は S3 の署名付き URL。開発は `config/storages.py` の `SignedFileSystemStorage` が署名付きの URL `/private/{token}` を作り、DEBUG のときだけの `serve_private` が署名と期限を確かめて渡す

#### Blog（ブログ）
- リッチテキスト `richtext`
- サムネイル画像
- プロモーションを含むか `is_promotion`。投稿者が作成と編集の画面で決め、真なら詳細画面に「この記事はプロモーションを含みます」と出し、一覧のカードに PR の印を付ける
- 詳細画面に見出しの目次 `widgets/Toc` を出す。見出しにはリンクをコピーするボタン、コードの枠にはコピーのボタンを付ける
- 有料部分 `paid_text` と値段。有料部分があれば `Product` を作り、値段はそこに持つ。有料部分を空にすると `Product` を消す
  - 有料部分と値段の組み合わせの誤りは FE で出す
  - 詳細 `GET /media/blog/{ulid}` は、投稿者本人と買った人にだけ `paid_text` を返し、ほかの人には空にする。一覧には有料部分を入れない
  - 詳細は、有料部分の文字数 `paid_text_count` と画像の枚数 `paid_image_count` も返す。空白とリンクのカードは文字数に入れない。買っていない人には、無料部分の終わりを薄くし、その下に購入の枠 `widgets/Paywall` を出す。「購入する」で開くモーダルに、残りの文字数と画像の枚数を出す
  - 買う：`POST /payment/product/checkout` に `product.ulid` を送る。[payment.md](payment.md) の「Product」
- 作成と編集の画面のエディタ `widgets/TextEditor` に、AI 連携を設定した人向けの AI がある。本文と有料部分のどちらのエディタにも付く。鍵と `Plan.is_ai` の条件は、チャットの AI と同じ。FE の状態と handler は `useAi` にまとめる
  - 書く `POST /media/blog/ai/write`・`ask_blog_write_ai`：本文の HTML と指示を送ると、後に足す `Append` か書き直す `Replace` と、その HTML を返す。文章を選んでいるときは選んだ範囲を送る。有料部分のエディタは、本文を `context` に入れて送り、AI は読むだけにする。FE は右のパネル `AiPanel/Write` から送り、本文に直接入れて色を付け、エディタの下の `AiPending` で確定・もう一度・元に戻すを選ぶ。本文の書き換えと範囲の追跡は `TextEditor/AiWrite.ts`。確定の前は、AI が足した文や直した文だけに続けて指示でき、直したときは前後を `AiPanel/Compare` で比べられる
  - どの AI の機能も、画面で選んだ会社 `provider` を受け、無いときは `UserCustom.ai_provider` を使う
  - 幅 760px 以下では、AI のパネルを本文の下に出す
  - 添削・整える・デザインは、任意の補足 `instruction` を送れる。AI には `<note>` で渡し、決まりに反する補足には従わせない
  - 添削 `POST /media/blog/ai/proofread`・`ask_blog_proofread_ai`：誤字 `Typo`・表記ゆれ `Notation`・わかりやすさ `Clarity`・構成 `Structure` の提案を10件まで返す。AI の返事は JSON だけ受け、本文にない文字を指す提案は捨てる。FE は本文から `before` を探して、`after` に書き換える。構成の提案は読むだけ
  - 整える `POST /media/blog/ai/format`・`ask_blog_format_ai`：見出し・箇条書き・段落・強調・区切り線から種類を選び、整えた HTML と変えた所を返す。`is_text_keep` が真のときは、本文の文字が変わっていれば結果を捨てる。FE は前後を並べたモーダルで見せ、適用は本文を差し替える 1 回の操作にする
  - デザイン `POST /media/blog/ai/design`・`ask_blog_design_ai`：基調の色 `color`・雰囲気 `mood`（`Calm`・`Bold`・`Soft`）・つける所 `kinds`（段落の左の線・見出しの下の線・蛍光ペン・区切り線・引用・文字の色）を送ると、色と線を付けた HTML と変えた所を返す。色は基調の色から BE が濃い・薄い・とても薄いの 3 つを作って AI に渡し、文章が変わった結果と、渡していない色を使った結果は捨てる。エディタが持つ線・蛍光ペン・文字の色・引用の見た目だけを使う。FE は「整える」と同じ前後のモーダル `AiPanel/Compare` で見せる
  - タイトルと内容の案 `POST /media/blog/ai/title`・`ask_blog_title_ai`：無料の本文の文字だけを送り、タイトル3つと紹介文を返す。押した案だけを欄に入れる。有料の本文は送らない
  - 文章を選んだときの「AI で直す」は、パネルの「書く」を開く
  - 内部の情報を答えさせない指示は、チャット・アナリティクスと共通の `domain/ai/guard.py` の `ai_guard`

#### Comic（漫画）
- メイン画像
- ComicPage による複数ページ管理
- ページ順序制御
- 作成・編集画面のページのエディタ `widgets/ImageListEditor` で、ページを足す・外す・並べ替える。画像と同じ部品。選んだサムネイルは、一覧の先頭に固定して出し、並べ替えない。編集では `PUT /media/comic/{ulid}` に、残すページの保存先のパスと新しいページの目印の空の文字を並べた `pages` と、新しいページのファイル `new_pages` を送る。外したページの行は消し、残すページの行は消さずに並びだけ変える。行を作り直すと、django_cleanup が残すページのファイルまで消す
- 販売するときは、投稿者が決めたページ数までを試し読みにし、その先は購入した人と投稿者だけに URL を返す
  - 買っていない人には、購入の枠に残りのページ数を出し、「購入する」で購入のモーダルを開く。全ページ数 `page_count` から、返した `pages` の数を引く
  - 値段の範囲の外は `error.comicPriceRange`
- サムネイルを除く全部のページは、配信しない保存先 `STORAGES["comic"]` に置く。開発は `myus/private` の `comics/`、本番は別の S3 のバケット `COMIC_BUCKET_NAME`。サムネイルは公開の保存先に置く
- ページは縮めず作り直さず、撮った場所などの情報だけを、画素を変えずに消して置く
  - ページの URL は `create_comic_page_url` で作る、1時間 `COMIC_URL_EXPIRE` だけ使える署名付き URL
  - 管理画面の取得はページを `path`・`url` の組で返し、編集では `path` で残すページを送る。一覧ではページを返さない
- 詳細画面では `widgets/ImageViewer` で1ページずつ切りかえる。PC では、ページの高さを画面の高さの 60% に固定し、縦横比を保って収める
- シリーズに前・次の漫画があれば、最初のページの前と最後のページのあとに `widgets/Media/Series/Confirm` を出し、読むか聞く。試し読みで続きのページが残っているときは、次は聞かない。移ると全画面を解除し、先頭のページから開く

#### Picture（画像）

##### 保存と配信

- 1回の投稿に5枚まで上げられる。1枚は30MBまで。行は `PictureImage` に持つ
- 画像とサムネイル、漫画のページは JPEG と PNG だけを受け付ける。ほかの画像は WebP も受け付け、GIF は Quip と広告の画像だけ受け付ける
- 上げた画像は変換しない。縮めず、作り直さず、配信しない保存先 `STORAGES["picture"]` にそのまま置く。開発は `myus/private` の `pictures/`、本番は別の S3 のバケット `PICTURE_BUCKET_NAME`
  - 撮った場所などの情報だけを消す。JPEG・PNG の EXIF・XMP・IPTC・テキストを外し、画素はそのまま残す。向きだけの EXIF は入れ直す
  - Pillow でファイルの頭だけを読み、画面に出る向きでの幅・高さと形式を保存する
  - 見せる URL は `create_picture_image_url` で作る、1時間 `PICTURE_URL_EXPIRE` だけ使える署名付き URL。漫画のページと同じく、取得は画像を `path`・`url` の組で返す
- サムネイル `Picture.thumbnail` は、投稿者が作成と編集の画面で選ぶ。作成では必須で、編集では選んだときだけ差し替える。公開の保存先に置く。一覧のカードと、詳細の先頭に出す

##### 作成・編集と詳細の画面

- 作成・編集画面では、漫画のページと同じ部品 `widgets/ImageListEditor` で5枚まで足す・外す・並べ替える。選んだサムネイルは、一覧の先頭に固定して出し、並べ替えない。編集では `PUT /media/picture/{ulid}` に、残す画像の保存先のパスと新しい画像の目印の空の文字を並べた `images` と、新しい画像のファイル `new_images` を送る。残す画像の行は消さずに並びだけ変える。管理画面の一覧では画像を返さない。作成と編集の送信だけタイムアウトを30分 `LARGE_UPLOAD_TIMEOUT_MS` にする
- 詳細画面では、漫画と同じ `widgets/ImageViewer` で、サムネイルを先頭にして1枚ずつ切りかえる。選んだ画像の幅・高さを右に寄せて出す。サムネイルには出さない。画像の上では右クリックのメニューとドラッグを止める
- シリーズの前・次の画像を見るかは、漫画と同じ `widgets/Media/Series/Viewer` で、最初の画像の前と最後の画像のあとに聞く

##### 原寸の販売

- 値段を付けると `Product` を作り、買った人は投稿の全部の画像をダウンロードできる。見せる画像とダウンロードする画像は同じファイルで、見るのは誰でも全部できる
- 値段の範囲の外は `error.picturePriceRange`
- 買った人が商用で使ってよいかを、投稿者が `is_commercial` で決める。著作権の扱いは投稿者に任せる
- 販売の入力は漫画と同じ `widgets/SaleInput` に、商用の可否の切り替えを入れる
- 詳細 `GET /media/picture/{ulid}` は、`images`・`is_commercial` も返す
- ダウンロード `GET /media/picture/{ulid}/download`・`get_picture_download_url`：投稿者と購入した人にだけ、全部の画像をまとめた zip の、1時間だけ使える URL を返す。販売していなければ `error.pictureNotForSale`、購入していなければ `error.pictureNotPurchased`
- URL には、ダウンロードとして渡す指定 `response-content-disposition` を付ける。ハイレゾ音源の URL も同じ関数 `create_download_url` で作る
- zip は `タイトル.zip` の名前で、`create_zip` が圧縮せずに作り、元のファイルと同じバケットの `download/` に置く。中身とタイトルが同じなら使い回し、1日で消える
- 詳細画面では、投稿者と購入した人には「ダウンロード」、ほかの人には購入の枠 `widgets/Paywall` を出し、「購入する」で購入のモーダルを開く。どちらにも枚数と商用の可否を出す。ダウンロードは zip を1つ落とす。中の画像は、並びの順に `01` からの番号を名前にする

#### Chat（チャット）

##### 基本

- サムネイル画像 `thumbnail`。作成と編集の画面で選ぶ。作成では必須で、編集では選んだときだけ差し替える
- 期限 `ends_on`。空のときは無期限で、期限を過ぎると書き込めなくなる
- メッセージは WebSocket `ws/chat/detail/<ulid>` でリアルタイムに届く。メッセージは「Message」の節
- スレッド数、参加者数カウント
- 通知音。開いているチャットに、ほかの人のメッセージが届いたときに鳴らす。ログインした人だけ、チャットの上の欄か通知設定の画面で通知音の範囲を選ぶ。選択肢は `UserNotification` の `sound_mode`
  - チャット以外の自分あての通知も、すぐ届くものは鳴らす。通知音の範囲がメンションのときは、自分を `@` で呼んだものだけ鳴らす
  - タブをいくつ開いていても、1つのメッセージで鳴るのは1回だけ。Web Locks で、先に取ったタブだけが鳴らす。一度も操作していないタブは鳴らさない

##### 有料チャット

- チャットへの参加を売る。値段を付けると `Product` を作り、行があれば有料。チャットに有料の印のカラムは持たない
- 値段の範囲の外は `error.chatPriceRange`
- 販売の締め切り `sale_ends_on` は投稿者が決める。期限 `ends_on` があるときは必須で `error.salePeriodRequired`、期限の30日前までにする。30日前までかは `domain/media/chat/validation.py` が確かめる。期限が30日未満のチャットは有料にできず、FE は `error.salePeriodTooShort` を出す。締め切りは公開日以降にする `error.salePeriodBeforePublished`。30日は、今日と公開日の遅い方から数える。締め切りを過ぎると買えない `error.saleClosed`
- 買った人は、期限まで参加できる。期限が無ければ、買ってから30日。参加できる期限が切れたら買い直せる。参加できる期限は `Purchase.expires_at` に持つ
- 参加できるのは、期限内の購入がある人と投稿者だけ。判定は `get_chat_joinable_data`。読む・書き込む・WebSocket でつなぐのすべてで確かめる
  - 詳細 `GET /media/chat/{ulid}` は、`sale_ends_on` と、買った人には参加できる期限 `expires_at` も返す。参加できる期限はチャットの詳細の欄に出す。参加できない人には、題名・説明など外側だけ返し、`messages` を空にする
  - スレッドの返信 `GET /media/interaction/message/{message_ulid}`・メッセージの作成・編集は、参加できない人には `error.chatNotPurchased` を返す。自分のメッセージの削除は、参加できる期限が切れてもできる
  - WebSocket は、Cookie の `access_token` でユーザーを確かめ、参加できない人の接続を閉じる
- 詳細画面では、参加できない人にはメッセージの欄の代わりに購入の枠 `widgets/Paywall` を出し、WebSocket につながない。参加できる期限と、販売の締め切りがあれば締め切りを枠とモーダルに出す。締め切りを過ぎたら、購入のボタンの代わりに「販売は終わりました」と出す。締め切りの日は、日付だけを今日の日付と比べる
- 購入した人がいるときは、販売の締め切りを早めることもできない `error.salePeriodShortened`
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
- どのプランでも作れる。作れる数は `Plan.max_playlist` で、超えると `error.playlistLimit`。数は作るときだけ確かめる。プランを下げても上限を超えた分は残り、編集もできる
- 公開されていない楽曲は、楽曲の持ち主以外には出さない
- 説明文は1000文字まで。サムネイルは中の楽曲の画像から選び、その画像を `thumbnail` に入れる。選んでいないときは1曲目の画像にする
- 名前・説明文・サムネイル・公開・楽曲の並びは `PUT /media/collection/playlist/{ulid}` でまとめて保存し、楽曲を1つ足すのは `POST /media/collection/playlist/{ulid}/audio`
- 自分のプレイリストは投稿管理の `/manage/playlist` に、ほかの投稿管理と同じ表で並ぶ。行を選んでまとめて削除できる
- 編集の画面は `/manage/playlist/$ulid`。名前・説明文・サムネイル・公開・楽曲の並び替えと外すことができ、ボタンは「保存」と、管理の一覧へ戻る「戻る」
- 再生の画面は `/userpage/playlist/$ulid`。「すべて再生」「シャッフル再生」でミニプレイヤーに流し、公開していれば共有できる。ボタンは、作った人のユーザーページへ戻る「戻る」だけ
- ユーザーページの「投稿」の右の「プレイリスト」に、その人の公開プレイリストだけを出す

#### MediaRelation 親作品と関連作品
- 関連作品の投稿者が、元にした作品を親作品として選んでつなぐ。種類をまたいでつなげ、6種類すべてで使える。有料チャットは今は親作品にも関連作品にもできない
- 投稿ごとに、ほかの人が使ってよい範囲を決める仕組みは持たない。元にした作品を使ってよいかは、投稿者の自己責任とする
- メディアのテーブルには持たず、中間テーブル `MediaRelation` の `parent_type`・`parent_id`・`child_type`・`child_id` でつなぐ。投稿を削除すると、親作品としても関連作品としても外す
- 親作品は1つの作品に10個まで。`domain/relation/validation.py` の `RELATION_PARENT_MAX_COUNT`
- 親作品に選べるのは、公開中で、関連作品より先に作った作品だけ
- 親作品の投稿者の承認は要らない。つながれたら親作品の投稿者に `Relation` の通知を送る。通知設定は `is_relation`。通知の対象は関連作品で、押すと関連作品を開く。返すときは、`title` に受け取る人の親作品のタイトルを、`child_title` に関連作品のタイトルを入れる。1つの関連作品が同じ人の親作品を2つ以上つないだときは、その1つのタイトルを出す。親作品が非公開か削除で見つからないときは、その通知を出さない
- 関連作品の投稿者は、親作品をまとめて入れ替える。`PUT /media/metadata/relation/{media_type}/{ulid}`
- 親作品の投稿者は、自分の作品から関連作品を外せる。`DELETE /media/metadata/relation/{media_type}/{ulid}/children/{child_type}/{child_ulid}`
- 詳細に出す親作品の一覧と関連作品の数は `GET /media/metadata/relation/{media_type}/{ulid}`、関連作品の一覧はホームと同じ形で `GET /media/metadata/relation/{media_type}/{ulid}/children` が返す。どちらも公開中の作品だけで、有料チャットは出さない
- 画面では、詳細のアバター行の下に、親作品とハッシュタグを 1 段ずつ畳める面で出す。投稿者には「＋ 追加する」のチップを出し、ハッシュタグと同じくその場で親作品を検索して選び、保存する。検索はホームの検索を使う
- 関連作品がある作品の詳細に、面の下に「関連作品を見る」ボタンを出す。件数は出さない。押すと `/media/relation/{種類}/{ulid}` に移り、親作品をサムネイル・チャンネル名・公開日の帯で出し、ホームと同じカードの並びで関連作品を出す。右上の並び替えのアイコンで、メディア一覧と同じ新しい・おすすめに並び替え、`sort` で送る。親作品の投稿者には、関連作品を外す一覧に切り替えるボタンを出す

### インタラクションシステム

#### Like
- メディアとコメントのいいねを1つのテーブルで持つ。ユーザー・対象の種類 `object_type`・対象の ID `object_id` を1行で持ち、この組で一意。押した日時 `created_at` を持つ
- `object_type` はメディアの6種類と `Comment`・`Quip`。`domain/like/` の `LikeInterface` の1つで読み書きする
- `POST /media/interaction/like/media`・`like_media` と `POST /media/interaction/like/comment`・`like_comment` で、いいねと取り消しを切りかえる。メディアは `AnalyticsMetric` の `Like`・`Unlike` を数え、コメントは持ち主に通知 `Like` を送る。取り消すと通知も消す
- いいねの数は `Like` の行を数える。列には持たない

#### Comment
- 階層構造
- メディアタイプと ID による汎用的な関連付け
- いいね機能。`Like`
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

#### Quip
- 文と画像だけを短く発信する。作品ではなく、メディアの種類に入れない。持ち主 `author` はユーザー。発信する名前は個人か、自分のチャンネル `channel`
- 本文は300文字 `QUIP_TEXT_MAX` まで。画像は4枚まで `QuipImage` で、文か画像のどちらかは要る。画像は長い辺を 1,600 `QUIP_IMAGE_MAX_SIDE` に縮めて保存し、作品のサムネイルと同じ小さい画像 `{名前}_small.webp` も作る。一覧には小さい画像の `thumbnail`、押して拡大したときは元の画像の `image` を出す
- 本文の `#タグ` は `QuipHashtag` に名前で持ち、`Hashtag` のテーブルには入れない。名前の長さ・文字・重複は `domain/quip/validation.py` が確かめる
- 追記 `QuipNote`：持ち主が自分の Quip に足す文で、5件まで `QUIP_NOTE_MAX_COUNT`。作成・編集・削除ができる
- 本文の編集で `edited_at` を入れる。画像とチャンネルは変えられない
- 削除は `deleted_at` を入れ、返信も一緒に消す。通知も消す。返信は、書いた人のほかに、返信先の持ち主も消せる
- リポスト `QuipRepost`：他の人の Quip を、ユーザーごとに1回だけ付け外しする。元の持ち主に通知 `Repost` を送り、通知設定は `is_like`。自分の Quip はできない
- いいねは `Like` の `Quip`。持ち主に通知 `Like` を送る
- 返信は `parent` で持ち、返信への返信はできない。持ち主に通知 `Reply` を送る。吹き出しのアイコンを押すと、発信と同じモーダルが開いて返信を書く。一覧には返信の数だけを出し、数を押すと Quip 1件の画面に移って、返信が古い順に並ぶ。返信には、いいね・編集・削除だけができる
- 固定 `pinned_at`：自分の Quip を1件だけ、ユーザーページの先頭に置く。2件目を固定すると前の固定は外れる。返信は固定できない
- 保存 `QuipBookmark`：Quip を自分だけの「保存」タブに入れる。新しく保存した順に並べ、持ち主に通知せず、数も出さない。返信は保存できない
- API は `/api/quip`。タイムライン `GET /quip/timeline` は、フォローしている人と登録しているチャンネルの Quip と、フォローしている人のリポストを新しい順に返す。一覧 `GET /quip` は `author`・`channel`・`parent`・`hashtag` で絞る
- トレンド：`GET /quip/trend` は、直近7日 `TRENDING_DAYS` のいいね × 10 + 返信 × 5 + リポスト × 8 が 0 より大きい Quip を、多い順に返す。`GET /quip/hashtag/trend` は、直近7日に使われた数の多いハッシュタグを5つ返す
- 本文の MyUs の作品の URL は、FE がカードにする。カードは3つまで `MEDIA_LINK_MAX`。作成の画面から、自分の公開している作品を選んで添付もできる `widgets/Modal/QuipMedia`

#### Follow
- フォロワー/フォロー関係管理
- 双方向の関係を記録

#### Subscribe
- ユーザーのチャンネル登録

#### WatchLater
- 後で見る動画。ユーザーと動画を1行で持ち、この組で一意。プランで制限せず、誰でも使える
- ビデオの詳細の下の一覧も、一覧のカードと同じく、カーソルを乗せるとサムネイルで再生し、「後で見る」に足すボタンが出る。`widgets/Card/Media/Video/Side`
- 動画の詳細で `POST /media/collection/watch-later` に `is_watch_later` を送って入れ外しする。入れたかどうかは詳細の `mediaUser.is_watch_later` で返す
- 一覧は `GET /media/collection/watch-later` が入れた日時の新しい順で返す。公開中の動画だけを出す
- 画面はサイドメニューの「後で見る」から開く `/menu/watch-later`

#### WatchHistory
- 見た作品の履歴。ユーザー・メディアの種類・作品の ID を1行で持ち、この組で一意。見た秒数 `seconds` と見た日時 `watched_at` を持つ
- 動画とオーディオは、`POST /analytics/watch` で視聴時間を送るたびに `seconds` を足し、`watched_at` を新しくする。ブログ・漫画・画像・チャットは、詳細を開いたときに `watched_at` だけを新しくする
- 記録するのはログインしている人で、カスタム設定の `is_history_saved` が真のときだけ。記録を止めても、貯めた履歴は残る
- 一覧は `GET /media/collection/watch-history` が見た日時の新しい順で返し、メディアの種類で絞れる。公開中でなくなった作品は出さない。`DELETE /media/collection/watch-history` に `ids` を送ると、自分の履歴だけを消す
- 画面はサイドメニューの「視聴履歴」から開く `/menu/watch-history`。表で並べ、チェックを付けた履歴をまとめて消す
- 「おすすめ」の並びに使う。[一覧の並び](#一覧の並び)

#### Notification
- 送信者 `sender`/受信者 `receiver`
- 通知タイプとオブジェクトの汎用的な関連付け
- 確認済み/削除済み状態管理
- 受け取る人が決まっている通知は、WebSocket `ws/notification` ですぐ届く。ログイン中はどの画面でもつなぐ。送るのは通知の `ulid` だけで、保存が確定してから送る。画面は通知の一覧を取り直し、ベルの印を新しくする
- 新しい投稿のように、全員で1件を共有する通知 `receiver` なしは、投稿者をフォローしていて、その種類の通知をオンにしている人に送る
- チャットの返信とメンションは、画面の右上に知らせ `NoticeToast` を5秒出す。そのチャットを開いているときは出さない。通知設定で切った種類は、通知を作らないので知らせも音も出ない

### マスターデータ・その他

#### Category / Hashtag
- カテゴリは日本語と英語の名前を持つ。ハッシュタグは入力された名前だけ
- メディアはカテゴリを必ず1つ持つ `ForeignKey`。メディアに使われているカテゴリは削除できない
- ハッシュタグは `MediaHashtag` で作品とつなぐ。メディアの種類 `media_type`・作品の ID `object_id`・`hashtag`・並び `sequence` を1行で持ち、メディアの集約が一緒に読み書きする。1作品に20個まで

#### NgWord
- ハッシュタグに使えない語

#### SearchTag
- ユーザーごとの検索タグ管理
- 表示順序制御

#### AccessLog
- IP アドレス記録
- アクセス対象の記録

#### ViewLog
- メディアの閲覧を1回ごとに1行で残す。メディアの種類・カテゴリ・見た人の地方・日時を持つ
- 残すのは、メディアの閲覧数 `view_count` を足したときだけ。同じ IP アドレスから続けて見ても、`AccessLog` で間を空けたものしか数えない
- 地方は、ログインしている人のプロフィールの国と都道府県から決める。ログインしていない人とプロフィールが空の人は空
- 全体広告の料金を、カテゴリごと・地方ごとの閲覧数から決めるときの元にする。今は貯めるだけで、どこからも読まない

#### AdvertiseLog
- 全体広告の再生とクリックを、1回ごとに1行で残す。広告・作品・見た人・種類・場所・IP アドレス・料金から引いた額 `amount`・日時を持つ
- 種類は `AdLogType` の再生 `Play` とクリック `Click`、場所は `AdLogSource` の動画の中 `Video` と広告の欄 `Aside`
- 再生は、動画の中で広告が5秒流れたら数える。5秒より短い広告は、最後まで流れたら数える。本編の前と途中は、それぞれ1回と数える。広告の欄で流れる動画は数えない
- クリックは、6つのメディアの詳細の画面で、全体広告のリンクを押したときに数える
- 作品は `Analytics` の行で持つ。作品を消しても、どの投稿者の分かが残る。広告も `deleted_at` を入れるだけなので、どの広告の分かが残る
- 数えないもの：投稿者が自分の作品で見た分、掲載中でない広告、公開していない作品、個別広告。同じ IP アドレス・広告・作品・種類・場所の組は、`AD_LOG_INTERVAL` の5分の間は1回だけ数える
- 広告の `impression` は広告を選んで返した回数、`view_count` は `AccessLog` で間を空けたクリックの合計で、どちらも `AdvertiseLog` とは別に数える
- 引いた額の決まりは「Advertise」の「予算」にある。引かなかった記録は `amount` が0
- 投稿者に広告の売上を分配するときの元にする。分配は [payment.md](payment.md) の「広告の売上の分配」

#### AdvertiseShare
- 全体広告の売上の分配を、ユーザーと月ごとに1行で残す。月 `month` は `2026-12` の形
- `amount` はその月の分配の額、`transfer_amount` は送る額。送らない月は0にし、残りは次の月に繰り越す
- `external_id` は決済会社の送金の ID、`transferred_at` は送った日時。まだ送っていなければ空

#### AdvertiseShareChannel
- 広告の売上を分配するチャンネルを、1チャンネルに1行で残す
- 条件を満たしたチャンネルの持ち主が、チャンネルの編集画面で有効にした時に足す。条件は [payment.md](payment.md) の「広告の売上の分配」
- `started_at` は分配を始めた日時。この日時より後の分だけを分配する。空なら、運営者が止めている

#### Analytics

- アナリティクスの土台。分析する対象 `object_type`・`object_id` ごとに1行で、`AnalyticsDaily` などの記録がここにつながる
- 対象は6つのメディアとチャンネルとユーザー。投稿者 `owner`・チャンネル `channel`・カテゴリ `category`・公開日時 `published_at`・消えた日時 `deleted_at` を持つ。ユーザーの対象は `channel`・`category` が空で、チャンネルの対象は `category` が空。公開日時は、メディアは公開日時、チャンネルは作成日時、ユーザーは登録日時
- 行は、その対象に初めて数を足すときに作る
- `AnalyticsDaily` と `AnalyticsViewer` は `Analytics` の集約のルートに入らない。`domain/analytics/daily/` の `AnalyticsDailyInterface` と、`domain/analytics/viewer/` の `AnalyticsViewerInterface` が、それぞれ読み書きする。日ごとの数と視聴者は行が多いので、`AnalyticsData` の中には持たせず、`AnalyticsDailyInterface` の `save`・`sum_by_day`、`AnalyticsViewerInterface` の `bulk_save`・`sum_by_day` などで扱う
- `channel`・`category`・`published_at` は、メディアを保存したとき `save_analytics_data` で合わせる。メディアを消したとき `delete_analytics_data` が `deleted_at` に消した日時を入れ、行と数は残す
- 投稿者 `owner` は、作品を消しても投稿者の合計から抜けないように行に持つ

#### AnalyticsDaily

##### 数えるもの

- アナリティクスの元になる、日ごとの数。`Analytics`、何の数か `metric`、日付 `counted_on` ごとに1行で、起きるたびに `count` を1つ足す
- 対象は6つのメディアとチャンネルとユーザー。何の数かは表示・閲覧・いいね・いいねの取り消し・コメント・登録・登録解除・フォロー・フォロー解除
- 解除は、行を消さずに解除として数える
- 日付は日本時間で区切る
- プランに関わらず全員の数を残す。見られるのを `Plan.is_analytics` で決めるのは、読む側
- 閲覧は `view_count` を足したときだけ数える。フォローと登録は、状態が変わったときだけ数える
- ユーザーページの閲覧は、対象をユーザーにして閲覧として数える。FE がユーザーページを開くたびに `POST /userpage/{ulid}/view`・`increment_userpage_view` を送り、同じ IP アドレスからは `AccessLog` で間を空けたものしか数えない
- 数を足すときは `AnalyticsMetric` に値を足す。テーブルは変えない

##### 視聴時間と視聴者維持率

- 動画とオーディオの視聴時間は、何の数かを視聴 `Watch` にし、`count` に秒数を足す。FE の `useWatch` が再生している実際の時間をため、15秒ごとと、止めたとき・終わったときに `POST /analytics/watch`・`increment_media_watch` で送る。1回に送れるのは1〜60秒。画面を離れたときの、送る前の秒数は数えない。広告の動画は数えない
- 時間帯ごとの閲覧数のために、閲覧を数えるとき、日本時間の時 0〜23 を `position` にして、同じ数を `ViewHour` にも数える。`ViewHour` は日ごとの推移には使わない。数え始めた日より前の時間帯は 0
- 視聴者維持率のために、動画とオーディオの長さを20に分けた区間 `position` ごとに、何の数かを `Retention` にして数える。`useWatch` が1回の再生で通った区間を覚え、視聴時間と一緒に、まだ送っていない区間を `positions` で送る。同じ再生の中では、1つの区間を1回しか数えない。ほかの数の `position` は 0
- 視聴時間は、ほかの数と同じく API の日ごとの数で返す。平均視聴時間は、FE で視聴時間を閲覧数で割って出す。カードは、メディアを絞っていないときと、動画・オーディオのときだけ出す

##### 表示回数とクリック率

- 表示回数は、何の数かを表示 `Impression` にし、どこから来たかの `source` を付ける。FE の `useImpression` が、一覧のカードが半分以上見えたときに1回だけ積み、1秒ごとにまとめて `POST /analytics/impression`・`increment_media_impression` で送る。1回に送れるのは50件まで。ログインしていない人も数える。公開されていない作品は数えない
- クリック率は、API の日ごとの数と閲覧の `source` から、FE で出す。分子は `Home`・`Search`・`Userpage`・`Collection`・`Series`・`Playlist`・`WatchLater`・`Relation` から開かれた閲覧、分母は表示回数。`Direct`・`External`・`Other` の閲覧は分子に入れない

##### どこから来たか

- メディアの閲覧には、どこから来たか `source` を持たせる。ほかの数は空。一意の決まりに `source` を含めるので、閲覧の行は入口ごとに分かれる
  - 入口 `AnalyticsSource` は、ホーム・メディアの一覧の Home、そこで検索していた Search、ユーザーページの Userpage、シリーズの Series、プレイリストの Playlist、後で見るの WatchLater、ほかの作品の詳細の Relation、そのほかの画面の Other、ほかのサイトの External、URL を直接開いた Direct
  - `Collection` は、シリーズ・プレイリスト・後で見るを分ける前の記録で、新しくは記録しない。視聴履歴は Other
  - FE の `lib/source.ts` が、アプリの中の前の画面から決める。最初に開いた画面では `document.referrer` が別のサイトなら External、空か同じサイトなら Direct
  - 記録を始める前の閲覧は空のまま

##### 読み方

- 読むのは `GET /analytics?period=28&media_type=Video`・`get_analytics`。料金プランの `is_analytics` が無い人は断る `error.analyticsPlanRequired`
  - 期間 `AnalyticsPeriod` は 7・28・90・365 日。今日までの期間と、その前の同じ長さの期間を読む
  - 何の数かごとに、日ごとの数 `counts` と前の期間の日ごとの数 `previous_counts` を返す。合計は DB で日ごとに足す `sum_by_day`
  - 作品ごとの閲覧数は、期間に多く見られた上位10件。DB で作品ごとに足す `sum_by_object`。消した作品は出さない
  - 作品の閲覧と、ユーザーページの閲覧 `userpage` は分けて返す。日ごとに足すときは、メディアの行と、チャンネル・ユーザーの登録とフォローの行と、ユーザーページの閲覧の行を別々に読む
  - どこから来たか `sources` は、期間の作品の閲覧を入口ごとに足し、多い順に返す。入口ごとの合計 `count` と、日ごとの数 `counts` を持つ。DB で入口と日ごとに足す `sum_by_source_day`。入口が空の、記録を始める前の行は数えない。FE は多い4つと、残りをまとめた「ほかの流入元」を積み上げ面にする
  - メディアで絞ると、閲覧・いいね・コメントと作品ごとの閲覧数が絞られる。登録とフォローは絞らない
  - 売上は口座を登録した人にだけ返す。帳簿の `Transfer`・`TransferReversal` を日ごとに足す。通貨は円
  - よく売れた作品 `sales` も、口座を登録した人にだけ返す。期間の `Sale`・`Refund` を売った作品ごとに足し、売上の額の多い上位 `ANALYTICS_WORK_LIMIT` 件を、売れた数 `sale_count` と額 `amount` つきで返す。返金は売れた数から引く。メディアで絞ると、その種類だけ

##### 1つの作品の読み方

- 1つの作品は `GET /analytics/{media_type}/{ulid}?period=28`・`get_media_analytics`。持ち主の作品だけ返し、ほかの人の作品は `error.forbidden` で断る。閲覧・いいね・コメントの推移と、どこから来たか、区間ごとに通った回数 `retention`、作品の閲覧数・いいねの合計を返す。`retention` は期間の行を `get_ids` → `bulk_get` で読んで足す。同じ持ち主の、同じ種類の作品すべての区間ごとの回数 `average_retention` も返す。DB で区間ごとに足す `sum_by_position`。FE は2つを、最初の区間に対する割合にして重ね、前の区間から一番下がった所に印を付ける。売上は返さない

##### AI の解析

- AI 連携を設定した人が、アナリティクスの数字を AI に読み解いてもらう。全体は `POST /analytics/ai`・`ask_analytics_ai`、1つの作品は `POST /analytics/{media_type}/{ulid}/ai`・`ask_media_analytics_ai`、作品の比較は `POST /analytics/compare/ai`・`ask_compare_analytics_ai`。期間 `period`・メディアの種類・比べる数 `metric` は、読み方の API と同じ
- 数字は `get_analytics`・`get_media_analytics` で読み、`convert_analytics_prompt`・`convert_media_analytics_prompt` で文にして `<analytics>` に入れて渡す。プランと持ち主の確かめも、その API のとおり。AI の側は `get_ai_data` で、`is_ai` が無い人は `error.aiPlanRequired`、キーが無い人は `error.aiNotConnected` で断る
- 返すのは `provider`・`model`・`text`。気づきを3つまでと、次にやることを2つまで、数字から言える範囲で書く。使うモデルは、チャットの AI への質問と同じ `ai_model`

#### AnalyticsViewer

- ログインしている人が、チャンネルの作品を見た日 `viewed_on` を1日1行で持つ。対象がチャンネルの `Analytics`・ユーザー・日で一意
- 新しい視聴者とリピーターは `AnalyticsDaily` に足さず、この行から画面を開くたびに数える。`NewViewer`・`ReturningViewer` は数える結果の名前
- ログインしている人が作品を開くたびに、`increment_media_view` が、その日の行が無いときだけ足す。ある日に見た人は、期間より前に行が無ければ新しい視聴者、あればリピーターにする
- 自分のチャンネルと、カスタム設定で視聴履歴を止めている人と、ログインしていない人は数えない
- カードは作品ごとの画面には出さず、メディアを絞っても同じ数

##### 視聴者の層

- `GET /analytics` の `viewer_layer`・`previous_viewer_layer` が、ログインしている人を、期間の中で見に来た日の数で3つに分けた人数を返す。1日だけ `once`・2〜3日 `occasional`・4日以上 `frequent`。境目は `ANALYTICS_VIEWER_OCCASIONAL_DAYS`・`ANALYTICS_VIEWER_FREQUENT_DAYS`
- `AnalyticsViewer` の行から、持ち主のチャンネルの視聴者を、人ごとの見に来た日の数で数える `AnalyticsViewerInterface` の `count_by_days`。前の期間は、同じ長さのすぐ前の期間
- 「新しい視聴者」（初めて来た人）とは別の分け方。FE は割合の帯にして、今の期間と前の期間を並べる

##### 年齢層

- `GET /analytics` の `viewer_age`・`previous_viewer_age` が、ログインしている人を、期間の最後の日の年齢で分けた人数を、若い順のリストで返す。17歳まで・18〜24・25〜34・35〜44・45〜54・55歳から。境目は `ANALYTICS_VIEWER_AGES`。前の期間は、視聴者の層と同じ
- 人数の合計が `ANALYTICS_VIEWER_AGE_MIN` 人に満たない期間は、誰の年齢か分かってしまうので、すべて 0 を返す
- 年齢は `UserProfile.born_on` から出す。`AnalyticsViewerInterface` の `count_by_born_on` が、持ち主のチャンネルの視聴者を生年月日ごとの人数で数え、usecase が年齢の区切りに振り分ける
- 視聴者の層とは別のカード。FE は割合の帯にして、今の期間と前の期間を並べる

##### 投稿の効果

- `GET /analytics` の `posts` が、期間の中に公開した作品を、公開日の古い順に返す。メディアの種類で絞ったときは、その種類だけ。消えた作品は出さない。多くても `ANALYTICS_POST_LIMIT` 件
- 公開日は `Analytics.published_at`。期間の始めの日の 0 時以上、終わりの日の次の日の 0 時より前
- FE は、日ごとの閲覧数の折れ線に、公開した日の破線を重ねる。公開した日から 3 日間の閲覧数の平均を、その前の 3 日間と比べる。前の期間の `previous_counts` も使うので、期間の初めの作品も前の 3 日が出る。公開から 3 日たっていない作品は比べない

##### 作品の比べ方

- `GET /analytics/compare` が、投稿者の直近5作品を公開日の新しい順に返す。メディアの種類は混ぜる。消えた作品は出さない
- 作品ごとに、公開した日から28日までの日ごとの数 `counts` を返す。公開から28日たっていないときは、今日まで。足して累計にするのは FE
- 比べる数は `metric` で選ぶ。閲覧 `View`・いいね `Like`（いいねの取り消しを引く）・視聴時間 `Watch`。数え方は `analytics_compare_metrics`
- 公開した日は `Analytics.published_at`。`AnalyticsDaily` を使う。プランで制限する

#### Advertise

##### 基本

- 広告コンテンツ管理
- 画像/動画対応。動画は全体広告が5分まで、個別広告が30秒まで。動画は高さ 720p までの MP4 に変換して保存し、元より大きくはしない。変換できないファイルは `error.fileTypeInvalid`
- 表示期間設定
- 削除は `deleted_at` を入れ、行と画像・動画は残す。消した広告は、一覧・編集・配信・ユーザーページのどこにも出さず、個別広告の件数にも数えない
- 全体/個別配信設定。`type` が `All` のものが全体広告、`One` のものが個別広告

##### 全体広告の申し込みと掲載

- 全体広告は、地域のほかに、性別 `gender` と年齢層 `ages` で出す相手を選べる。性別は「すべて」「男性」「女性」、年齢層はアナリティクスと同じ6つから選ぶ。料金は変わらない
- 性別を絞った広告は、性別が「秘密」の人に出さない。ログインしていない人には、性別と年齢層を絞っていない広告だけを出す
- 全体広告は有料で、誰でも投稿管理の広告の画面から申し込める。掲載期間は1週間・2週間・4週間から選ぶ。作ると支払待ち `Pending` になり、払うと支払済み `Active` になって、払った日から掲載が始まる。審査はない
- 支払待ちの広告は、一覧の状態に「未払い」と出す。作成と編集の画面の「申し込む」で確認のモーダルを開き、料金と返金の条件を見てから払う
- 支払待ちの広告は、編集の画面の「申し込みをキャンセル」でキャンセル済み `Canceled` にできる。`POST /advertise/{ulid}/cancel`・`cancel_advertise`。開いたままの支払の画面で払うと、掲載が始まる
- 全体広告は、出す地域を1つ以上選ぶ。選んだ地域の人にだけ出す。全部を選べば、どこにでも出す
- 地域は `Region` の8つの地方で、東北・関東・中部・近畿・中国・四国・九州・海外。北海道は東北に、沖縄は九州に入れ、日本の外はすべて海外にする

##### 料金

料金は `domain/advertise/price.py` の定数で決める。料金 = 選んだ地方の料金の合計 × 段の倍率 × 週の数 × 形式の倍率。使った人の数は、`AccessLog` の直近30日の IP アドレスの数で数える。

| 地方 | 1週間の料金 |
|---|---|
| 関東 | 300円 |
| 近畿・中部 | 200円 |
| 東北・中国・四国・九州・海外 | 100円 |

| 直近30日に使った人 | 段の倍率 |
|---|---|
| 1,000人まで | 1倍 |
| 10,000人まで | 3倍 |
| それより多い | 10倍 |

| 形式 | 倍率 |
|---|---|
| 画像だけ `Image` | 1倍 |
| 動画 `Video` | 2倍 |

- 動画の長さで倍率を分けない
- 作成の画面は `GET /payment/advertise/price` で見積もりを出す。支払の `POST /payment/advertise/checkout` は、送られた額を使わずにサーバーで計算し直し、払う額を広告の `price`・`currency` に残す
- 支払待ちのうちは、動画や地域を替えると料金を計算し直す。払ったあとは、画像だけの広告に動画を足せず、料金の高くなる地域にも替えられない

##### 予算

全体広告の料金を予算として、再生とクリックのたびに引く。引いた額は広告の `play_amount`・`click_amount` に足し、`AdvertiseLog` の `amount` にも残す。単価は `domain/advertise/price.py` の定数で決める。

| 起きたこと | 引く額 |
|---|---|
| 動画の広告が5秒流れた | 2円 `AD_PLAY_PRICE` |
| 広告が押された | 20円 `AD_CLICK_PRICE` |

- 動画の広告は、予算を使い切るまで掲載する。使い切れば掲載期間の途中でも終え、残っていれば掲載期間を過ぎても続ける
- 画像だけの広告は、掲載期間の終わりまで掲載する。クリックで予算を使い切っても終えない。残った予算は MyUs の売上にする
- 動画の広告のクリックに使えるのは、予算の半分 `AD_CLICK_LIMIT_RATE` まで。超えた分は記録だけして引かない
- 同じ広告の再生で引くのは、1人につき1日3回 `AD_PLAY_LIMIT` まで。3回に届いた人には、動画の中でその広告を流さず、ほかの広告も無ければ流さない
- 同じ広告のクリックで引くのは、1人につき掲載中に1回だけ
- 人は、ログインしていればユーザー、していなければ IP アドレスで分ける
- 動画の詳細の画面は、広告が終わるたびに次に流す広告を取り直す

##### 表示

- 全体広告は表示のたびに、見る人の地域を選んだものから1件を選ぶ。払った額に比べて表示が遅れている広告を先に選び、どの広告も表示回数が1週間あたりの料金に比例するようにする。表示の進み具合は `usecase/advertise/convert.py` の `ad_pace` で、表示回数 ÷ 1週間あたりの料金と掲載が始まってからの日数の積で出す。同じなら、その中からランダムに選ぶ
- 見る人の地域は、ログインしている人のプロフィールの国と都道府県から `utils/functions/map.py` の `prefecture_region` で決める。ログインしていない人や、都道府県を入れていない人には、全部の地域を選んだ広告だけを出す。性別と年齢層も、プロフィールの性別と生年月日で絞る
- 全体広告を選んで返したときに、表示回数 `impression` を1つ増やす。全体広告を出さない設定の人には、小さく表示するだけなので数えない。投稿管理の広告の一覧に、クリック数と並べて出す
- 一覧のクリック数は、全体広告が `AdvertiseLog` のクリックの数、個別広告が `view_count`

##### 広告の詳細

- 広告主は、一覧の詳細のアイコンから `/manage/advertise/{ulid}/report` を開く。`GET /advertise/{ulid}/report`・`get_advertise_report`。全体広告だけで、支払待ちと個別広告には出さない
- 表示回数・再生・クリック・クリック率、予算の使った額と残り、日ごとの推移、クリックされた場所とメディアを出す。再生・クリックは `AdvertiseLog` から数え、料金がかかった回数を添える
- クリック率は、クリック ÷ 表示回数 `impression`
- どの作品やチャンネルで出たかと、見た人の情報は返さない
- 動画の詳細では、動画のある全体広告だけから選ぶ。本編の前と途中に流し、右の欄にも同じ広告を出す。動画のある全体広告が無ければ、全体広告は出さない。`GET /advertise/global` の `is_video` で分ける

##### 返金

- 申し込んだあとの返金はしない。止めたいだけなら、広告主が編集の画面で公開をオフにする
- 不具合で掲載できないときは、運営者が Stripe のダッシュボードで返金し、Django admin で広告をキャンセル済み `Canceled` にする
- 払ったときの取引の id を広告の `transaction_id` に残す。返金の webhook は、ほかの返金と同じく帳簿に記録する

## セキュリティ設計

### 認証・認可
- アカウント登録はメールに送ったリンクから行う
- JWT を Cookie で渡す。access は1日、refresh は30日。ログアウトでトークンの `jti` を Redis のキャッシュで失効させる。パスワードを変えると、それまでのトークンは使えなくなる
- パスワードは Django の `validate_password` で確かめ、よくあるパスワードや、ユーザー名に似たものを弾く
- ログイン・メール送信に IP ごとの回数の制限を付ける。ログインはアカウントごとにも失敗の回数で止める。本番は回数を Redis に記録し、プロセスをまたいで数える
- 管理画面は Django admin の `/admin/` だけ
- 本番は HTTP を HTTPS へ転送する `SECURE_SSL_REDIRECT`。HSTS は1時間 `SECURE_HSTS_SECONDS = 3600` で返す。サブドメインの `SECURE_HSTS_INCLUDE_SUBDOMAINS` と `SECURE_HSTS_PRELOAD` は、ドメインの全サブドメインが HTTPS だと確かめるまで入れない
- AI 連携の API キーは [UserCustom](#usercustom) のとおり暗号にして保存する

### データ保護
- CSRF：`/api/` への書き込みは `Origin` ヘッダーを `OriginCheckMiddleware` で確かめる
- アップロード：画像は中身のマジックバイトを確かめる。動画・オーディオは ffprobe で形式を調べ、許可した形式だけを変換する。ffmpeg・ffprobe はファイル以外のプロトコルを読まない
- 販売するファイルと漫画のページ・画像は、配信しない保存先に置き、期限付きの署名付き URL でだけ渡す
- 動画とオーディオの URL には、期限付きのトークンを付ける。[infrastructure.md](infrastructure.md) の「動画とオーディオのトークン」
