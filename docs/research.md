# 競合調査

ほかのサービスの作りや値段を調べた記録。ここには調べた事実だけを書き、MyUs で決めたことは [roadmap.md](roadmap.md)・[myus.md](myus.md)・[payment.md](payment.md) に書く。

- 各節に調べた日を書く。値段や条件は変わるので、使う前に最新の値を確かめる
- 「確かめ方」が知識の節は、検索で裏を取っていない。数字は目安として扱う
- 新しく調べたら、話題ごとに節を足す。同じ話題を調べ直したら、その節を書きかえて日付を直す

## 会員の月額

調べた日：2026-11-16。確かめ方：知識。

| サービス | 月額 |
|---|---|
| pixiv プレミアム | 約360円 |
| note プレミアム | 約500円 |
| ニコニコ プレミアム | 約790円 |
| Spotify | 約980円 |
| YouTube Premium | 約1,280円 |

聴き放題の月額は、オーディオブックとラジオの節にある。

## 販売の手数料

調べた日：2026-11-20。確かめ方：知識。

| サービス | 運営の取り分 | 投稿者の取り分の目安 |
|---|---|---|
| BOOTH | 5.6%と1件22円 | 約94% |
| pixivFANBOX | 10% | 約90% |
| Patreon | 10%と決済の手数料 | 約85〜87% |
| Substack・Gumroad | 10%と決済の手数料 | 約85〜87% |
| note の有料記事 | 利用料と決済の手数料を合わせて15〜20%ほど | 約80〜85% |
| Bandcamp | 15%、売上が増えると10%。ほかに決済の手数料 | 約80% |
| YouTube のメンバーシップ | 30% | 70% |
| Apple Podcasts の番組の月額 | 最初の1年は30%、2年目から15% | 70〜85% |
| Apple・Google のアプリ内課金 | 30%、条件で15% | 70〜85% |
| Audible に出す ACX | 値段は Audible が決める | Audible だけで売る契約で40%、ほかでも売る契約で25〜30% |

- Stripe の手数料は、日本のカードで約3.6%。ドルの決済は1回ごとに約0.30ドルかかる
- Stripe Connect には、投稿者の口座ごとの月額や送金の手数料がかかることがある。日本での条件は確かめていない

## 投稿者の稼ぎ方

調べた日：2026-11-20。確かめ方：知識。

| YouTube の方法 | 中身 |
|---|---|
| 広告の売上の分配 | 収益化している投稿者に分ける。ふつうの動画は55%、ショートは45% |
| チャンネルメンバーシップ | 月額で投稿者を応援し、特典を受け取る |
| スーパーチャット | ライブやチャットでお金を贈る |
| 有料の作品の販売 | 映画や講座などを売る |
| Premium の売上の分配 | 広告なしのプランの売上を、見られた時間で分ける |

### YouTube で広告の売上をもらえる条件

調べた日：2026-12-24。確かめ方：検索した公式のページの要約。

| 項目 | 条件 |
|---|---|
| 登録者 | 1,000人以上 |
| 見られた量 | 1年で4,000時間以上か、ショートが90日で1,000万回以上 |

- 登録者500人からは、メンバーシップなど、広告のほかの稼ぎ方を先に使える

出典：

- [YouTube パートナー プログラム](https://www.youtube.com/intl/ja_jp/creators/partner-program/)

## 投げ銭

調べた日：2026-12-29。確かめ方：Stripe と YouTube の公式のページの本文と、法律事務所の解説。法律は、専門家にも金融庁にも確かめていない。

### Stripe の条件

- チップは「提供した商品やサービス (コンテンツなど) に関して支払われる必要があります」と書いている
- 日本では「個人に対する寄付をサポートできません」と書いている。友人どうしの送金などの、個人間の送金も扱わない
- 投稿者が、コンテンツに関連するチップを受け取ったり、限定コンテンツやデジタル商品を売ったりできるサイトは「制限がある業種」に入る。使えるかを確かめるために、Stripe の追加の審査が要る
- 承認されたサイトの中の投稿者は、それぞれが事前の承認を取らなくてよい

### YouTube の Super Thanks

- 金額は、いくつかの価格帯から選ぶ。支払は1回ごと
- コメント欄に色の付いたコメントを出せる。コメント・チャンネル名・プロフィール写真・金額は公開される
- 払い戻しはできない。コメントが削除されたり非表示になったりしても返さない
- コメントをオフにした動画では使えない

### 資金決済法

- 投げ銭は、作り方によって「資金移動業」に当たり、登録が要ることがある。登録しないで行うと、銀行法の違反になる可能性がある
- お金を受け取って渡すだけの形でも、中身が個人間の送金なら、資金移動業の対象になる
- SHOWROOM は、前もって買った Show Gold で贈る形にし、前払式支払手段の発行者として届け出ている。投稿者には、運営者が決めた計算で分配金を払う

出典：

- [チップや寄付の受け付けに関する要件 - Stripe](https://support.stripe.com/questions/requirements-for-accepting-tips-or-donations?locale=ja-JP)
- [禁止業種および制限付き業種 - Stripe](https://stripe.com/jp/legal/restricted-businesses)
- [Super Thanks を購入する - YouTube ヘルプ](https://support.google.com/youtube/answer/9632365?hl=ja)
- [Super Thanks の利用資格、利用可能な地域、ポリシー - YouTube ヘルプ](https://support.google.com/youtube/answer/10879035?hl=ja)
- [配信による投げ銭サービスの法律的な問題と導入に必要な条件とは - モノリス法律事務所](https://monolith.law/corporate/live-streaming-throw-money)

## note の有料記事

調べた日：2026-11-18。確かめ方：公式ヘルプと解説記事。

- 記事ごとに投稿者が値段を付け、読者が1本ずつ買う。値段は下の「有料記事と有料コミュニティの値段」
- エディターで段落を選び、有料エリアの線を入れる。線より前は誰でも読め、後ろは値段と購入のボタンに替わる
- ほかに、記事をまとめて売る有料マガジンと、月額で入るメンバーシップがある
- 振り込むときにも定額を引く

出典：

- [note の有料記事の解説](https://www.sungrove.co.jp/note-paid-article/)
- [note 公式ヘルプ：プレミアム会員でできること](https://www.help-note.com/hc/ja/articles/360000279862-noteプレミアム会員でできること)
- [note 公式ヘルプ：有料ラインの設定](https://www.help-note.com/hc/ja/articles/360008882894)
- [note で売る方法の解説](https://atsoho.com/blog/side-job-note-how-to-sell)

## 有料記事と有料コミュニティの値段

調べた日：2026-11-25。確かめ方：公式ヘルプ、運営会社の発表を紹介した記事、解説記事。

| サービス | 形 | 設定できる値段 | よくある値段 |
|---|---|---|---|
| note の有料記事 | 1本ずつ | 100〜50,000円。プレミアム会員は100,000円まで | 500円以下が約65%。よく売れている上位20%の平均は、読み物が983円、実用のノウハウが1,842円 |
| note のメンバーシップ | 月額 | 100〜50,000円。プレミアム会員は100,000円まで | 分からなかった |
| オンラインサロン | 月額 | サービスによる | 月1,000〜5,000円が多い。趣味・エンタメは980〜3,000円、ビジネス・投資は高め。入りたい人が払ってよい額の平均は約2,190円 |
| Discord のサーバーのサブスクリプション | 月額 | $2.99〜$199.99 | 公式のひな形は $4.99。例は $2.99〜$9.99 |
| Substack・Ghost のニュースレター | 月額 | Substack は $5 から | $5〜$8 が多く、中央値は $7 |

- note は、高い値段を付けられるのをプレミアム会員に限っている

出典：

- [note、有料コンテンツの動向分析結果を公開 - マナミナ](https://manamina.valuesccg.com/articles/4766)
- [note有料記事・マガジンの平均価格は？200コンテンツを調査 - note](https://note.com/niko_book1990/n/n86f15f4f16e6)
- [価格の設定とお支払い方法について - note ヘルプ](https://www.help-note.com/hc/ja/articles/360011270114)
- [オンラインサロンの販売価格の相場と設定方法 - FANTS](https://biz.fants.jp/magazine/contents/5012/)
- [オンラインサロンに関する調査 - PR TIMES](https://prtimes.jp/main/html/rd/p/000000032.000048988.html)
- [Server Subs 104: Price your Subscription - Discord](https://pax.discord.com/creators/server-subs-104-price-your-subscription)
- [Discord server subscriptions now available with $2.99 - $199.99 - TweakTown](https://www.tweaktown.com/news/89720/discord-server-subscriptions-now-available-with-2-99-199-sub-options/index.html)
- [1,486 newsletters on Ghost charge exactly the platform's $5 default - PPC Land](https://ppc.land/1-486-newsletters-on-ghost-charge-exactly-the-platforms-5-default/)

## ハイレゾ音源

調べた日：2026-11-19。確かめ方：知識。今の値段が載ったページは見つからなかった。

| サイト | 1曲 | アルバム | 決め方 |
|---|---|---|---|
| mora | 400〜600円ほど | 3,000〜4,500円ほど | レーベルが決める。192kHz は 96kHz より高いことがある |
| e-onkyo music・今は Qobuz に統合 | 400〜600円ほど | 3,000〜5,000円ほど | レーベルが決める |
| OTOTOY | 300〜500円ほど | 2,000〜3,500円ほど | インディーズが多く、少し安め |
| Qobuz | 1.5〜2.5ドルほど | 15〜25ドルほど | レーベルが決める |
| Bandcamp | 下限1ドル。投稿者が決める | 投稿者が決める | 買う人が多めに払える。音質で値段を分けない |

出典：

- [PHILE WEB：ハイレゾ配信サイトの紹介](https://www.phileweb.com/review/column/201403/10/341.html)
- [PHILE WEB：ハイレゾ音源の入手法と選び方](https://www.phileweb.com/review/column/202005/15/1023.html)
- [Roon コミュニティ：Qobuz と Bandcamp の比較](https://community.roonlabs.com/t/digital-music-purchases-qobuz-or-bandcamp/228249)
- [Qobuz の 24bit ハイレゾの一覧](https://www.qobuz.com/us-en/quality/HD-24-bit/download-streaming-albums)

## オーディオブック

調べた日：2026-11-20。確かめ方：検索した記事。

| 売り方 | 値段 |
|---|---|
| Audible の単品の表示の例 | 1,849円・2,479円など。会員は少し安い |
| 会員でない人の単品 | 1冊3,000〜4,000円ほどと書く記事もある |
| 聴き放題 | Audible は月1,500円、audiobook.jp は月1,330円 |

アメリカでは長さで値段を決めるのがふつう。業界の目安で、記事によって少しずつ違う。

| 長さ | 値段 |
|---|---|
| 1時間まで | 7ドル未満 |
| 1〜3時間 | 7〜12ドル |
| 3〜7時間 | 12〜20ドル |
| 7〜12時間 | 18〜25ドル |
| 12時間より長い | 25〜35ドル以上 |

- ACX の値段と取り分は「販売の手数料」にある。値段は Audible が長さをもとに決める
- おおよその長さは、短い朗読が30分〜1時間半、講座が1〜2時間、ビジネス書が4〜6時間、長編の小説が8〜12時間以上。これは知識からの目安

出典：

- [オーディブルの料金は高い? 他サービスとの比較やデメリットを解説](https://appllio.com/audible-pricing)
- [ドコモ いちおしパックの記事](https://ichioshi.smt.docomo.ne.jp/articles/common/511101)
- [Audible の作品ページの例](https://www.audible.co.jp/pd/The-Bookshop-Woman-オーディオブック/B0CTD3C47G)
- [Reedsy: Audiobook distribution](https://reedsy.com/blog/guide/audiobooks/distribution/)
- [Scribecount: Audiobook pricing strategies](https://scribecount.com/author-resource/audiobook-creation-guide/audiobook-pricing-strategies)
- [ACX: How royalties work](https://help.acx.com/s/article/how-royalties-work)
- [ACX: Audible's new royalty model](https://help.acx.com/s/article/audible-s-new-royalty-model)

## ラジオ・ポッドキャスト

調べた日：2026-11-20。確かめ方：検索した記事。Voicy と stand.fm は公式のページで確かめていない。Apple と Spotify は始めた2021年ごろの記事。

| サービス | 売り方 | 値段 |
|---|---|---|
| Voicy | プレミアムリスナーとして月額で聴く。1回だけの有料放送もある | 月額550円の記事が多い。1回だけの放送は880〜1,650円という記事もある |
| stand.fm | 有料コンテンツを1本ずつ売る | 一番多いのは120円、次が1万円・250円という調査がある |
| Apple Podcasts | 番組ごとの月額 | 投稿者は年19.99ドルのプログラムに入る |
| Spotify | 番組ごとの月額 | 始めたときは月2.99・4.99・7.99ドルから選ぶ形。手数料は最初の2年は取らない予定だった |

- ラジオは1本ずつ売るより、月額で聴き放題にする売り方が中心
- ラジオの1回は多くが15分〜1時間

出典：

- [Voicy 有料プランの比較 2026](https://app-tatsujin.com/voicy-paid-plans-2026-comparison/)
- [stand.fm で有料コンテンツ販売がスタート、最も多い価格帯](https://lilys.ai/ja/notes/creator-economy-20251207/standfm-paid-content-most-common-price)
- [Apple Podcasts Subscriptions vs. Spotify Paid Subscriptions vs. Patreon](https://routenote.com/blog/apple-spotify-patreon-podcasts/)
- [Spotify launches Paid Subscriptions for podcasts](https://podnews.net/update/spotify-paid-podcast-subscriptions)
- [Apple Podcasts Subscriptions is launched](https://podnews.net/update/apple-podcast-subscriptions-hello)

## 広告

調べた日：2026-11-20。確かめ方：知識。

### 売り方

| 売り方 | 主なサービス | 相手 |
|---|---|---|
| 自分で申し込む | Google・YouTube・Meta・X・TikTok・LINE | 個人や小さなお店も出せる。1日数百円からでも始められる |
| 問い合わせて個別に見積もる | ニュースサイト・雑誌のサイト・専門の小さなメディア | 主に会社。最低でも数万円からが多い |

### YouTube の広告

| 項目 | やり方 |
|---|---|
| 申し込み | 広告主は Google 広告から出す |
| 料金 | 予算の上限を決めて入札する。30秒以上見られたときかクリックされたときに払う形と、表示1,000回ごとに払う形がある |
| 出す相手 | 年齢・地域・興味・キーワード・出すチャンネルで絞れる |
| 審査 | 出す前に、広告のポリシーに合うかを自動と人の目で確かめる |
| 広告をなくす | YouTube Premium に入ると広告が出ない |

### 単価

相手を絞るほど単価が上がり、長いほど高くなる。人の多い地域や、広告を出したい会社が多い分野も高くなる。

### YouTube の動画の前の広告

調べた日：2026-11-24。確かめ方：YouTube の公式のヘルプと、ニュースの記事。

| 項目 | 今の決まり |
|---|---|
| 流す所 | 本編の前・途中・後。8分以上の動画だけ、途中に広告を入れられる |
| 飛ばせる広告 | 5秒たつと飛ばせる。長さの上限はない |
| 飛ばせない広告 | 15秒か20秒まで。6秒だけの短い広告もある。長い動画の途中では、2本続けて流すこともある |
| 投稿者が決められること | 新しく上げる動画では、本編の前と後に広告を入れるかの入り切りだけ。前に流すか後に流すか、飛ばせるかどうかは選べなくなった |
| 途中の広告 | 8分以上の動画で入り切りでき、入れる所を自分で決めるか自動にするかを選べる。自動の枠は、自分で決めた枠に足される |
| 収益化していない投稿者 | YouTube は、収益化していない投稿者の動画にも広告を流すことがある。投稿者には払わず、止めることもできない |
| 流れる種類の決まり方 | 投稿者ではなく YouTube が自動で選ぶ。広告主が広告ごとに形を決めて入札し、選ばれた広告の形で流れる。飛ばせない広告の長さは地域の基準で15秒か20秒で、テレビだけ30秒もある |

出典：

- [YouTube advertising formats - YouTube Help](https://support.google.com/youtube/answer/2467968)
- [Turn off ads for individual videos - YouTube Help](https://support.google.com/youtube/answer/6332943)
- [Manage mid-roll ad breaks in long videos - YouTube Help](https://support.google.com/youtube/answer/6175006)
- [YouTube removing individual ad controls for new videos - Search Engine Land](https://searchengineland.com/youtube-removing-individual-ad-controls-new-videos-431710)
- [YouTube will run ads on smaller creators' videos without paying them - Engadget](https://www.engadget.com/youtube-ads-on-small-creator-videos-111043478.html)
- [Changes to the YouTube Partner Programme - YouTube Help](https://support.google.com/youtube/answer/12843009)
- [About video ad formats - YouTube Help](https://support.google.com/youtube/answer/2375464)

### YouTube の広告の値段と長さ

調べた日：2026-11-25。確かめ方：Google 広告の公式のヘルプ。

| 広告の種類 | 長さ | 広告主が払う時 |
|---|---|---|
| 飛ばせる広告 | 上限なし | 30秒見られたとき。30秒より短い広告は最後まで見られたとき。クリックされたときも払う |
| 飛ばせない広告 | 15秒か20秒まで | 1,000回出るごとに払う |
| 6秒だけの短い広告 | 6秒 | 1,000回出るごとに払う |

- 飛ばせる広告は、5秒で飛ばされたら広告主は払わない
- 5分の広告でも30秒の広告でも、払う条件は「30秒見られたか」で同じ。長さで値段は変わらない

出典：

- [About skippable in-stream ads - Google Ads Help](https://support.google.com/google-ads/answer/6055025?hl=en)
- [About YouTube's cost-per-view (CPV) bidding - Google Ads Help](https://support.google.com/google-ads/answer/2472735?hl=en-EN)
- [About video ad formats - Google Ads Help](https://support.google.com/google-ads/answer/2375464?hl=en)

### 動画の広告の単価

調べた日：2026-12-24。確かめ方：検索した記事の要約。ニコニコは公式の資料、ほかは解説記事の値。

| サービス | 1回と数えるとき | 1回の値段 |
|---|---|---|
| YouTube | 表示されただけ | 0.3〜0.7円 |
| ニコニコの動画広告 | 表示されただけ | 0.8円から |
| TikTok | 6秒見た | 5〜60円 |
| YouTube | 30秒見たか、クリックした | 2〜25円。0.2円台からと書く記事もある |

- MyUs は5秒で数えて2円にした。クリックの20円は再生10回分と見た仮の値で、相場は調べていない

出典：

- [ニコニコのメディアガイド](https://mediaguide.kadokawa.co.jp/archives/018/202505/niconico_メディアガイド_20250303.pdf)
- [YouTube 広告の形式と料金](https://app-tatsujin.com/youtube-ad-formats-pricing-2026/)
- [YouTube 広告の費用相場](https://sienca.jp/blog/internetad/youtube-ads-benchmarkreport/)
- [動画広告の費用](https://stock-sun.com/column/video-ad-cost/)
- [TikTok 広告の費用](https://stock-sun.com/column/tiktokads-cost/)

## 国と通貨

調べた日：2026-11-14。確かめ方：公式ヘルプと外部の記事。呼び方は知識。

- YouTube Premium を有料で契約できる国と地域は120。中国は入っていない。ロシアは一時停止中
- YouTube Premium は、国ごとにその国の通貨で、物価に合わせて国ごとに決めた値段を請求する。為替で換算した値ではない。請求の通貨は、アカウントの国とお支払い方法で決まる

| サービス | 国を選ぶ欄の呼び方 | 英語 |
|---|---|---|
| YouTube の右上のメニュー | 場所 | Location |
| Google アカウント・Google のお支払い | 国/地域 | Country/region |
| Apple ID | 国または地域 | Country or Region |

- 香港・台湾・プエルトリコなど、国ではない地域が入るので、Google と Apple は「地域」を付けている
- YouTube の「場所」は、表示する内容を地域で変えるための設定で、支払いの通貨を決める項目とは違う

出典：

- [Premium memberships available locations & travel policies - YouTube Help](https://support.google.com/youtube/answer/6307365)
- [Cheapest YouTube Premium countries in 2026 - Cybernews](https://cybernews.com/vpn-guides/youtube-premium-discount/)
- [YouTube Premium cost around the world - Android Authority](https://www.androidauthority.com/youtube-premium-cost-around-the-world-3410557)

## アップロードの上限

調べた日：2026-11-23。確かめ方：YouTube の公式のヘルプ。

- YouTube の1本の上限は、256GB と12時間のどちらか短い方。誰でも同じ
- 長さは、電話番号を確かめていないアカウントは15分まで。SMS か音声で届くコードで確かめると、15分を超える動画を上げられる
- 解像度は、おすすめの一覧に 8K の 7680×4320 まである。4K・8K・HDR を上げるのに、アカウントの条件は書いていない。4K と 8K の間の解像度は、2022年から再生しなくなった
- 1日に上げられる本数の上限は、ヘルプに書いていない
- YouTube Premium やチャンネルの規模で、上げられる大きさ・長さ・解像度は変わらない。変わるのは電話番号の確認の有無だけ

出典：

- [Upload videos longer than 15 minutes - YouTube Help](https://support.google.com/youtube/answer/71673)
- [Video resolution & aspect ratios - YouTube Help](https://support.google.com/youtube/answer/6375112)
- [Upload High Dynamic Range videos - YouTube Help](https://support.google.com/youtube/answer/7126552)

## プレイリスト

調べた日：2026-12-02。確かめ方：検索した記事と公式のヘルプ。Spotify の無料プランの上限は、公式のページで確かめていない。

| サービス | 無料で作れる数 | 有料で変わること |
|---|---|---|
| Spotify | 上限は見つからなかった | 広告なし・オフライン再生・好きな曲を選んで再生・スキップの回数・AI でプレイリストを作る |
| YouTube Music | 無料で作れる。公開のプレイリストは1日に作れる数に上限がある | 広告なし・バックグラウンド再生・AI でプレイリストを作る |
| SoundCloud | 無料と有料の違いは見つからなかった。1つのプレイリストは500曲まで | 有料で変わるのは、主にアップロードの上限 |

- どのサービスも、プレイリストを作ることは無料で、数で分けていない。有料で売っているのは、聴き方の便利さと AI の機能
- Spotify のユーザーが作ったプレイリストは、始めてからの合計で約96.7億。2024年の1年に作られたのは約7.25億。1人あたりの数は公表していない
- 月に使う人を約7億人とすると、合計では1人あたり約14、1年では1人あたり約1つ作る計算。合計にはやめた人の分も入るので、今使っている人の数はこれより少ない。7億人は知識の値で、検索で裏を取っていない
- 1人あたり一番多く作る国は韓国で、ほかの国より5割多い

出典：

- [Spotify Free vs Premium - What Hi-Fi?](https://www.whathifi.com/advice/spotify-free-vs-premium)
- [Spotify Free vs. Premium - Tom's Guide](https://www.tomsguide.com/face-off/spotify-free-vs-premium)
- [Make or edit a playlist - YouTube Music Help](https://support.google.com/youtubemusic/answer/7205933)
- [YouTube rolls out an AI playlist generator for Premium users - TechCrunch](https://techcrunch.com/2026/02/10/youtube-rolls-out-an-ai-playlist-generator-for-premium-users)
- [Playlist Limits - SoundCloud Help](https://help.soundcloud.com/hc/en-us/articles/360005673974-Playlist-Limits)
- [Spotify Newsroom: data reveal](https://newsroom.spotify.com/tag/data-reveal/)
- [There are 8bn user-curated playlists on Spotify - Music Business Worldwide](https://www.musicbusinessworldwide.com/there-are-8bn-user-curated-playlists-on-spotify-725m-created-this-year-alone-daniel-ek-says)

## 投稿の決まり

調べた日：2026-11-15 と 2026-11-17。確かめ方：知識。

- YouTube は、1本の動画にハッシュタグが60個より多いと、すべて無視する。タイトルの上に出るのは、説明文の最初の3つ
- YouTube と Spotify は、楽曲の大きさを -14 LUFS にそろえる。YouTube は大きい楽曲を下げるだけで、小さい楽曲は上げない

## カテゴリの分け方

調べた日：2026-11-22。確かめ方：記事と知識。YouTube は公式のヘルプでは一覧を見つけられず、API の一覧を写した記事で確かめた。

- YouTube は、投稿のときに1つ選ぶ。選べるのは15個：映画とアニメ、自動車と乗り物、音楽、ペットと動物、スポーツ、旅行とイベント、ゲーム、ブログ、コメディー、エンターテイメント、ニュースと政治、ハウツーとスタイル、教育、科学と技術、非営利団体と社会活動。国によって選べるものが変わる
- ニコニコ動画は、2024年11月から17個のジャンル：エンターテイメント、ラジオ、音楽・サウンド、ダンス、動物、自然、料理、旅行・アウトドア、乗り物、スポーツ、社会・政治・時事、技術・工作、解説・講座、アニメ、ゲーム、その他、例のソレ。2019年にジャンルを入れ、前のカテゴリタグはやめた
- pixiv は、投稿の種類をイラスト・マンガ・小説・うごイラの4つに分けるだけで、ジャンルの一覧はない。分けるのはタグ
- note は、投稿の種類をテキスト・画像・動画・音声・つぶやきの5つに分ける。ジャンルの一覧は見つからなかった。分けるのはハッシュタグ
- Instagram・TikTok・X は、ジャンルを選ぶところがない。ハッシュタグとおすすめの仕組みで分ける
- どのサービスも、投稿の種類とジャンルを分けて持ち、種類の名前をジャンルに入れていない

出典：

- [YouTube の動画カテゴリの ID の一覧](https://mixedanalytics.com/youtube-video-category-id-list/)
- [ニコニコ大百科：ジャンル](https://dic.nicovideo.jp/a/%E3%82%B8%E3%83%A3%E3%83%B3%E3%83%AB)
- [ピクシブ百科事典：pixiv](https://dic.pixiv.net/a/pixiv)
- [note ヘルプセンター](https://www.help-note.com/hc/ja/articles/360019412153)

## 楽曲の権利

調べた日：2026-11-19。確かめ方：知識。出典で確かめていないので、管理団体と契約する前に確かめる。

- YouTube でカバー曲を投稿できるのは、YouTube が著作権管理団体と包括の契約を結んでいるから
- 管理団体が許諾するのは作詞・作曲の権利だけ。録音の権利はレコード会社などが持つので、原曲の音源はそのまま使えない
- 包括の契約は聴かせる配信を許すもので、ファイルの販売までは含まないことが多い

## 親作品と子作品

調べた日：2026-11-24。確かめ方：記事。今の登録の手順と画面は確かめられていない。

- ニコニコには、作品の元になった作品を「親作品」、そこから生まれた作品を「子作品」としてつなぐ「コンテンツツリー」がある。創作の連鎖を見せる仕組み
- 前身は「コモンズツリー」で、使った素材の ID を登録して、派生の関係を示していた
- 素材を置くニコニ・コモンズでは、作品ごとに使ってよい範囲のルールを決めて登録し、素材を使って作った作品もまた登録できた。載せる前に、公序良俗や著作権の侵害の疑いを事務局が確かめていた

出典：

- [ニコニコ大百科：コンテンツツリー](https://dic.nicovideo.jp/t/a/%E3%82%B3%E3%83%B3%E3%83%86%E3%83%B3%E3%83%84%E3%83%84%E3%83%AA%E3%83%BC)
- [ニコニコ大百科：ニコニ・コモンズ](https://dic.nicovideo.jp/t/a/%E3%83%8B%E3%82%B3%E3%83%8B%E3%83%BB%E3%82%B3%E3%83%A2%E3%83%B3%E3%82%BA)
- [ITmedia：ニコニ・コモンズに投稿してみた](https://www.itmedia.co.jp/news/article/0808/18/1080818071/)

## アカウントと信頼

調べた日：2026-11-20。確かめ方：知識。

- YouTube と Google アカウントでは、電話番号は基本は任意。怪しい登録のときだけ確認を求める
- YouTube で15分を超える動画、自分で作ったサムネイル、ライブ配信などを使うには、電話番号の確認が要る。目的は、1人で大量のアカウントを作るスパムを防ぐことと、アカウントを取り戻すときの本人確認。15分の上限は上の「アップロードの上限」
- X は、本物かどうかの印をお金で買えるようにして、信頼が落ちた

## note.com のドメイン

調べた日：2026-11-19。確かめ方：記事。

- 2014年に `note.mu` で始め、2018年12月に `note.com` と `note.jp` を高い値段で買い取り、2019年11月に移った
- 取った理由は、覚えてもらいやすさ、検索からの流入、海外に出る足がかり、競合に取られない守り
- `myus.com` は今も別の会社が事業に使っている

出典：

- [Business Insider Japan：note.com 取得の経緯](https://www.businessinsider.jp/post-184352)
- [note のサービス URL を note.com へ移行](https://newscast.jp/news/692041)

## 商標

調べた日：2026-11-19。確かめ方：J-PlatPat と米国の USPTO で検索。

- 日本では「myus」の登録は見つからなかった
- 米国の「MYUS」は MyUS.com の運営会社のもので、区分は 39 の運送・保管だけ。投稿サービスとは重ならない

## 法律の決まり

調べた日：2026-11-20。確かめ方：知識。一般的な読み方なので、始める前に専門家に確かめる。

- 個人情報保護法：取得する目的、運営者の名前と住所、苦情を受け付ける窓口、安全管理の措置を、本人が知れる状態にする。住所は請求があれば開示する形でもよい
- 資金決済法：お金で買えるポイントは前払式支払手段になり、使われずに残った額が1,000万円を超えると、届け出と、その半分の額の供託が要る。無料で付けるだけなら当たらない。お金に換えられると、送金の業として登録が要ることがある
- 特定商取引法：申し込む前に表記を見られれば足りる。サイトのすべての画面に置くことまでは求められていない

## 広告の売上を分配するときの税金

調べた日：2026-12-24。確かめ方：国税庁のタックスアンサー No.2502・2792・6496・6498 の本文と、note・ニコニコの公式の案内、税務のサイトの検索の抜粋。税理士には確かめていない。広告の売上の分配を名指しした国税庁の資料は見つからなかった。

### 源泉徴収

- 国税庁は「給与所得について源泉徴収義務を有する個人以外の個人が支払う弁護士報酬などの報酬・料金については、源泉徴収をする必要はありません」と書いている
- MyUs は個人事業なので、給与を払っていない間は、分配の源泉徴収は要らないと読める。家族に払う給与も給与に入る
- 源泉徴収が要る報酬・料金の一覧に、広告の売上の分配は無い。原稿料と講演料はある。著作権の使用料は所得税法204条1項1号にあり、分配がそれに当たるかは分からない
- note は公式の FAQ で、源泉徴収をしていないと書いている
- 給与を払い始めるときと、法人にするときは、もう一度確かめる

### 消費税とインボイス

- 仕入税額控除の決まりは、免税事業者を除く事業者が対象。MyUs が免税事業者の間は、投稿者がインボイスの登録をしているかは関わらない
- MyUs が消費税を納めるようになると、登録番号の無い投稿者に送った分の消費税を、全部は引けない。引ける割合は80%から70%・50%・30%と下がり、2031年9月30日で終わる
- 税務のサイトは、2026年10月から2028年9月までを70%と書いている。国税庁の本文では、割合ごとの期間までは確かめていない
- ニコニコは、番号の登録を任意にし、登録しなくても額を変えていない。2023年ごろの案内

出典：

- [No.2502 源泉徴収義務者とは - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2502.htm)
- [No.2792 源泉徴収が必要な報酬・料金等とは - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2792.htm)
- [No.6496 仕入税額控除をするための帳簿及び請求書等の保存 - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6496.htm)
- [No.6498 適格請求書等保存方式 - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6498.htm)
- [所得税法 第204条第1項 - Lawzilla](https://lawzilla.jp/law/340AC0000000033?n=ln204.1&mode=only)
- [note における確定申告、源泉徴収等についての FAQ](https://www.help-note.com/hc/ja/articles/26435214355353-note%E3%81%AB%E3%81%8A%E3%81%91%E3%82%8B%E7%A2%BA%E5%AE%9A%E7%94%B3%E5%91%8A-%E6%BA%90%E6%B3%89%E5%BE%B4%E5%8F%8E%E7%AD%89%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%81%AEFAQ)
- [クリエイター奨励プログラムのインボイス番号登録 - ニコニコインフォ](https://blog.nicovideo.jp/niconews/202518.html)
- [インボイスの経過措置は10月から70%に - 福岡の会計士の解説](https://cpa-ogushi.com/column/invoice-2026)

## 海外の投稿者への支払

調べた日：2026-12-24。確かめ方：Stripe の公式ドキュメントと、国税庁のタックスアンサーの本文。Stripe のサポートと税理士には確かめていない。

### Stripe で送れるか

- 海外の口座に送る越境入金は、プラットフォームと投稿者の口座の両方が、対象の国に無いと使えない。対象は米国・英国・EEA・スイス・カナダ・シンガポール・オーストラリアなどで、日本は入っていない
- そのほかの送金は、両方が同じ地域に無いとエラーになる。日本から海外の口座へは、今の送り方では送れないと読める
- 国が違うときの destination charge は、`on_behalf_of` で投稿者を売り手にする必要がある。日本のプラットフォームで使えるかは書かれていない
- Global Payouts は、米国と英国の事業者だけが使える
- 日本のアカウントは、ドルの残高を持てる地域に入っていない
- アダプティブプライシングは、買う人の通貨に円がある。日本の事業者が使えるかと、destination charge で使えるかは書かれていない
- 海外の口座の手数料は、日本の料金のページに載っていない

### 源泉徴収

- 海外に住む人に払う著作権の使用料は、国内の業務に使うものなら、20.42%の源泉徴収の対象になる。2027年分からは防衛特別所得税が加わる
- 作品の売上の投稿者の取り分と広告の売上の分配が、著作権の使用料に当たるかは分からない
- 給与を払っていない個人は源泉徴収をしなくてよいという例外は、弁護士報酬などの報酬・料金についてのもの。海外に住む人への使用料にも当てはまるとは書かれていない
- 租税条約で税率を下げるか免除を受けるには、投稿者の届出書を、最初に払う日の前日までに MyUs から税務署に出す。出さなければ、国内の税率で引く。国ごとの税率は確かめていない
- 納める期限は、引いた月の翌月10日。国外で払ったものを国内で払ったとみなすときは、翌月末日

### 消費税

- 海外の事業者が日本の利用者に電子的に売るものにも、消費税がかかる。消費者向けは、原則として売った海外の事業者が納める
- 国税庁長官の指定を受けたプラットフォームが代金を受け取るときは、プラットフォームが納める。国内の事業者が売るものは対象外
- 今は MyUs が売り手なので、対象外と読める。投稿者を売り手にすると、もう一度確かめる必要がある

### 海外の投稿者に開く前に確かめること

- 日本のプラットフォームから海外の口座に払う方法があるかを、Stripe のサポートに聞く
- 源泉徴収が要るかと、届出書の集め方を、税務署か税理士に聞く

出典：

- [Cross-border payouts - Stripe](https://docs.stripe.com/connect/cross-border-payouts)
- [Account capabilities - Stripe](https://docs.stripe.com/connect/account-capabilities)
- [Destination charges - Stripe](https://docs.stripe.com/connect/destination-charges)
- [Global Payouts - Stripe](https://docs.stripe.com/global-payouts)
- [Multi-currency settlement - Stripe](https://docs.stripe.com/payouts/multicurrency-settlement)
- [Adaptive Pricing - Stripe](https://docs.stripe.com/payments/currencies/localize-prices/adaptive-pricing)
- [Connect の料金 - Stripe](https://stripe.com/jp/connect/pricing)
- [No.2502 源泉徴収義務者とは - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2502.htm)
- [No.2878 - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2878.htm)
- [No.2884 - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2884.htm)
- [No.2885 - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2885.htm)
- [No.2888 - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2888.htm)
- [No.6118 - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6118.htm)
- [No.6568 - 国税庁](https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6568.htm)

## YouTube のアナリティクス

調べた日：2026-11-30。確かめ方：YouTube のヘルプ。

- YouTube Studio のアナリティクスは、概要・コンテンツ・リーチ・エンゲージメント・視聴者・収益・トレンドのタブに分かれる
- 概要は、閲覧数・総再生時間・チャンネル登録者・推定収益をまとめて出す
- コンテンツは、どう見つけられたか・何が見られたか・どう反応されたかを、動画・ショート・ライブなどの形式ごとに出す
- リーチは、表示回数・表示回数のクリック率・閲覧数・ユニーク視聴者数を出す
- エンゲージメントは、総再生時間と平均視聴時間を出す
- 視聴者は、新しい視聴者・ときどき見る視聴者・よく見る視聴者の割合を出す
- 収益は、パートナープログラムに入った人だけに出る。推定収益・RPM・CPM・収益の多い動画を出す
- トレンドは、視聴者や YouTube 全体で何が検索されているかを出す

出典：

- [Get started with YouTube Analytics - YouTube Help](https://support.google.com/youtube/answer/9002587?hl=en)
- [Get an overview of channel performance - YouTube Help](https://support.google.com/youtube/answer/9314414?hl=en-GB)
- [Understand your YouTube content performance - YouTube Help](https://support.google.com/youtube/answer/12220281)

## YouTube のおすすめ

調べた日：2026-12-04。確かめ方：検索した YouTube のヘルプ・公式ブログ・2016年の論文の要旨。ヘルプとブログの本文は開いておらず、検索の抜粋で確かめた。論文は要旨と一部だけで、全文は読んでいない。

- ホームのおすすめは、主に視聴履歴から作る。次の動画は、今見ている動画をもとにする
- 使う手がかりは、視聴履歴・検索履歴・高く評価・「興味なし」・見た後のアンケート。どれだけ見たか、どのくらいの頻度で見たかも使う
- 視聴履歴と検索履歴は、ユーザーが止めたり消したりできる
- ブログでは、手がかりを800億を超える情報と書いている
- 見た時間だけでなく満足したかを測るために、見た動画を星1〜5で評価してもらうアンケートを使う。アンケートで満足と答えた時間を「価値のある再生時間」と呼ぶ
- 2016年の論文では、作りは2段に分かれる。1段目で全部の動画から数百本の候補を選び、2段目でその候補を並べ替える
- 論文の並べ替えは、クリックされるかどうかではなく、見てもらえる時間の見込みで決める
- 「興味なし」は、学術の研究で、要らないおすすめを平均で約88%減らした。参加者の44%はこのボタンを知らなかった。YouTube の公式の数字ではない

出典：

- [How YouTube recommendations work - YouTube Help](https://support.google.com/youtube/answer/16089387?hl=en)
- [YouTube's Recommendation System - YouTube Help](https://support.google.com/youtube/answer/16533387?hl=en)
- [On YouTube's recommendation system - YouTube Official Blog](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/)
- [Deep Neural Networks for YouTube Recommendations - Google Research](https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/)
- [How to Train Your YouTube Recommender to Avoid Unwanted Videos - arXiv](https://arxiv.org/html/2307.14551v3)

## X のハッシュタグ

調べた日：2026-12-09。確かめ方：X の公式ヘルプの検索結果。

- 本文の `#タグ` はリンクで、押すと、そのタグを含む投稿の検索結果に移る
- 検索結果は、上のタブで切り替える。Top は関連度の順で、反応や共有の数などからアルゴリズムが選ぶ。Latest は新しい順
- ミュートやブロックしたアカウントの投稿は、どちらのタブからも除かれる

出典：

- [How to use hashtags - X Help](https://help.x.com/en/using-x/how-to-use-hashtags)
- [How to use X search - X Help](https://help.x.com/using-x/x-search)
- [Top search results FAQs - X Help](https://help.x.com/en/using-x/top-search-results-faqs)

## 動画のライブ配信の技術と料金

調べた日：2026-12-25。確かめ方：公式の料金のページ。技術の説明は知識。

| 使う所 | 技術 |
|---|---|
| 配信する人 → サーバー | RTMPS か WebRTC |
| サーバー → 見る人 | HLS。数秒遅れる。1秒より短くするなら WebRTC |
| コメント・視聴者数・開始のお知らせ | WebSocket。映像は流さない |

| | Amazon IVS（低遅延） | Cloudflare Stream |
|---|---|---|
| 受信と変換 | 1時間 $0.20（Basic）・$0.85（Advanced HD）・$2.00（Standard） | 無料 |
| 見る人への配信 | 日本で見る人1人1時間 SD $0.046・HD $0.092・フル HD $0.184。月1万時間まで | 1,000分 $1 |
| 録画の保存 | 料金のページでは確かめていない | 1,000分ごとに月 $5 |
| 1時間を100人が最後まで見たとき | HD で約 $9〜11 | 約 $6 |

- どちらも、見る人の数と時間に比例して増える

出典：

- [Amazon IVS の料金](https://aws.amazon.com/ivs/pricing/)
- [Cloudflare Stream の料金](https://developers.cloudflare.com/stream/pricing/)

## ショート動画の仕様

調べた日：2026-12-25。確かめ方：YouTube は公式のヘルプ。TikTok は解説サイトで、公式のページでは確かめていない。

| 項目 | YouTube ショート | TikTok |
|---|---|---|
| 長さ | 3分まで | アプリの撮影は10分、ファイルの投稿は60分まで。解説ごとに食い違う |
| 縦横 | 縦長か正方形 | 9:16 を推奨。横長も上げられる |
| 画質 | 1080p まで | 1080×1920 を推奨 |

出典：

- [YouTube の3分のショート](https://support.google.com/youtube/answer/15424877)
- [YouTube のショートの作り方](https://support.google.com/youtube/answer/10059070)
- [TikTok の解説サイト](https://riverside.com/blog/tiktok-video-size)

## 配信サービスの条件と配信の料金

調べた日：2026-12-25。確かめ方：公式のページ。TikTok と Instagram の条件は解説サイト。公式のページで読めなかったことは「未確認」と書く。

| サービス | 配信できる人 | 長さと録画 |
|---|---|---|
| YouTube ライブ | 16歳以上で確認済みのチャンネル。スマホは登録者50人以上。1,000人未満は視聴者が制限されることがある | スマホの配信は録画が残り、1,000人未満は初め非公開 |
| ツイキャス | 収益を受けるには18歳以上と本人確認 | 基本の時間を視聴者のコインで延ばす。録画は1週間以内に公開しないと消されることがある |
| ニコニコ生放送 | 未確認 | 30分ずつ延ばし、会員の種類とレベルで最長24時間。放送後にタイムシフトで見られる |
| TikTok LIVE・Instagram ライブ | フォロワー1,000人以上 | 未確認 |
| Twitch・17LIVE・Pococha・SHOWROOM・ミラティブ | 未確認 | 未確認 |

| 配信の仕組み | 料金 |
|---|---|
| Amazon IVS 低遅延 | 受信は1時間 Basic $0.20。日本の見る人1人1時間 SD $0.046・HD $0.092。Basic は画質を作り分けない |
| Cloudflare Stream | 配信は1,000分 $1 で、画質で変わらない。受信と変換は無料。録画の保存は1,000分ごとに月 $5 |
| CloudFront で自分で配る | 日本は1GB $0.114 から。月1TB まで無料。変換の費用は別 |

出典：

- [YouTube のライブ配信を始める条件](https://support.google.com/youtube/answer/2474026)
- [YouTube のスマホからのライブ配信](https://support.google.com/youtube/answer/9228390)
- [ツイキャスのヘルプ](https://twitcasting.tv/helpcenter.php)
- [ニコニコ生放送の配信](https://site.live.nicovideo.jp/broadcast.html)
- [TikTok と Instagram の解説サイト](https://www.socialcal.app/blog/how-to-go-live-on-instagram-tiktok)
- [Amazon IVS の料金](https://aws.amazon.com/ivs/pricing/)
- [Cloudflare Stream の料金](https://developers.cloudflare.com/stream/pricing/)
- [CloudFront の料金](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/)

## ライブの録画を残すか

2026-12-26 に Web 検索で調べた。公式の記述を確かめられたのは YouTube だけで、ほかは解説サイトの情報。

| サービス | 録画の残り方 |
| --- | --- |
| YouTube | 12時間未満の配信は自動で残る |
| Twitch | 事前に設定をオンにしたときだけ残り、7日・14日・60日で消える |
| Instagram | 事前に設定をオンにしたときだけ残り、30日で消える |
| TikTok | 約30日 |
| ツイキャス・ニコニコ生放送 | 配信者の設定や番組の種類で違う |
| Pococha・SHOWROOM・17LIVE | 確認できず |

出典：[YouTube](https://support.google.com/youtube/answer/6247592)・[Twitch](https://streamlabs.com/content-hub/post/how-to-watch-old-twitch-streams)・[Instagram](https://support.restream.io/en/articles/9056317-archive-your-instagram-streams)・[TikTok](https://dev.to/bulkdl/how-to-download-tiktok-live-replays-before-they-disappear-2026-step-by-step-3n1k)

## 画像の販売

調べた日：2026-12-28。確かめ方：PIXTA と BOOTH の上限は公式のページ。ほかは検索の結果で見た。

| サイト | 形式 | 1ファイルの上限 | 画素数・大きさ |
|---|---|---|---|
| PIXTA | 写真は JPEG。イラストは JPEG・PNG・ベクター | JPEG・EPS は50MB、PNG は30MB | 長辺と短辺の合計が1301〜35000px。元の大きさを上限に、小さいサイズを自動で作って分けて売る |
| Adobe Stock | 写真は JPEG | 45MB | 400万〜1億画素 |
| Shutterstock | 写真は JPEG・TIFF | ブラウザでは50MB | 400万画素以上 |
| DLsite | 作品は ZIP・RAR・7z | 10GB。公式では確かめていない | 漫画は JPEG を推奨 |
| BOOTH | ダウンロード販売のファイル | 1.2GB。ショップの合計は10GB、追加で100GB | 記載を確かめていない |
| note | 画像・ファイル | ファイルは50MB | 画像は横1280pxまでに縮むという個人の記述がある。公式では確かめていない |

- どのサイトも非圧縮の形式は求めていない
- 素材サイトは GIF も WebP も受け付けない。BOOTH と DLsite は、売る作品を ZIP などのファイルにまとめて渡せる

出典：

- [写真・イラスト素材ガイドライン - PIXTA](https://pixta.jp/guide/?p=7125)
- [Adobe Stock photo submission requirements](https://helpx.adobe.com/stock/contributor/submit-your-content/submit-photos/technical-legal-requirements-photo-submission.html)
- [1ファイルあたりの容量上限を1.2GBに引き上げました - BOOTH](https://booth.pm/announcements/916)
- [アップロードできるデータ容量の制限 - BOOTH ヘルプ](https://booth.pixiv.help/hc/ja/articles/230690347)
- [ファイルアップロード機能について - note ヘルプ](https://www.help-note.com/hc/ja/articles/360016349894)
- [漫画の描き手の note と BOOTH の比較](https://note.com/tagawa/n/nc8849647fcf5)
- [What are the technical requirements for images? - Shutterstock](https://submit.shutterstock.com/help/en/articles/10617390-what-are-the-technical-requirements-for-images)
- [DLsite の体験版の容量上限の引き上げ](https://info.eisys.co.jp/dlsite/6a81fa92b485c613?locale=default)
- [DLsite と FANZA の作品登録をまとめた記事](https://suihei.net/preparing-to-register-manga-on-dlsite-and-fanza/)
