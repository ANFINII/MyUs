# 決済システム

決済会社から届いたイベントを `PaymentEvent` に追記し、これを正とする。イベントソーシングの形で、ほかのテーブルはイベントから作る投影にし、イベントを流し直せば作り直せる。帳簿は、期間ごとの売上・返金・決済手数料・消費税の集計と、銀行への入金の照合に使う。

## 方針

- **`None` を使わない**：`| None` の代わりに、判別共用体・初期値 `""`・`0`・`datetime.min`・`Failed` の型で表す
- **金額は `MoneyData` で包む**：`amount: int` を単独で関数の引数にしない
- **`provider` は `PaymentEvent`・`PaymentCustomer`・`PaymentSeller`・`PaymentPayout`・`PriceExternal` だけが持つ**：サブスクリプション・取引は顧客からたどる
- **決済会社の ID `external_id` は文字列として持つだけ**：ドメインの側で中身を解釈しない
- **売り手は User**：別の `Merchant` テーブルは作らない。受け取り口座は `PaymentSeller` に、User と口座 ID の対応で持つ。MyUs のプランは、商品のオーナー `Product.owner` が空の商品で表す

## 商品の責任の所在

MyUs で売るものは、プラン・メンバーシップ・有料コンテンツのどれも、MyUs が売り手として決済の責任を持つ。Stripe Connect の destination charge で、決済は MyUs の Stripe のアカウントで行い、売上を商品のオーナーの口座に送る。

| 責任 | 持つ人 |
|---|---|
| 値段を決める・販売を止める・メンバーシップを閉じる | 商品のオーナー `Product.owner`。プランは MyUs |
| 売るものの中身 | 商品のオーナー |
| 決済・領収書・特定商取引法の表示 | MyUs |
| 買った人からの問い合わせ・返金 | MyUs。返金では、オーナーに送ったお金も送金の取り消しで取り戻す |
| チャージバック | MyUs。負けたお金はまず MyUs の残高から引かれる |
| Stripe の Product・Price・サブスクリプション | MyUs の Stripe のアカウントに作る |
| 売上の受け取り | 商品のオーナーの口座 `PaymentSeller`。MyUs は利用料 17% `PLATFORM_FEE_RATE`。画面の文言はフロントエンドの同じ名前の定数から出すので、変えるときは両方を直す を引く |

投稿者が自分の Stripe のアカウントで売り手になる direct charge にはしない。

## 全体像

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
    TxProj -->|購入の確定・返金| PayTables[(Purchase)]
    Apply -->|広告の支払| AdProj["save_ad_paid_data"]
    AdProj --> AdTables[(Advertise)]

    SubTables --> Screen[料金プランの画面]
    TxTables --> Ledger[export_ledger<br/>帳簿の CSV]
    PoTables --> Ledger
    LeTables --> Ledger
```

- `PaymentEvent` の届いた事実と `es_event` の集約の履歴が正で、ほかのテーブルはそこから作る投影。`reproject` で作り直せる。広告の掲載の開始だけは投影でなく、worker が `Advertise` に直接書く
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

## 通貨
- 値段は円だけで、海外のユーザーも円で払う。通貨は `utils/functions/map.py` の `country_currency` で決め、値段の `Price.currency` に持つ。ドルに対応する予定は [roadmap.md](roadmap.md) の「ドルに対応する」
- 金額は最小単位で持つ。$4.00 は 400
- 値段は 10 の倍数 `PRICE_UNIT` にする。外れると `error.priceUnit`。`domain/product/validation.py` が確かめ、FE も範囲と一緒に確かめる

## PaymentEvent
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
| 無し。広告の売上の分配を送ったときに `transfer_ad_shares` が作る | `AdSharePaid` | 分配（`AdShare`） |

- 売上を作るのは `invoice.paid` だけにし、`payment_intent.succeeded` からは作らない
- 0円の請求や、支払の PaymentIntent の無い請求の失敗・返金は記録せず、扱わないイベントとして 200 を返す
- 1つの請求に支払が複数あるときは、`invoice.paid` では支払済み `paid` の、`invoice.payment_failed` では支払中 `open` の支払を取引とする

## 決済の画面
- 決済の画面を作ると、同じ人が同じものに開いたままの前の画面を使えなくする。使えるのは最後に開いた画面だけ
- 同じものかは `CheckoutData.group` で見る。料金プランはどのプランでも `Plan`、ほかは商品か広告の ulid。Stripe では Checkout Session の metadata に入れる
- 前の画面を使えなくできなかったら、新しい画面の URL を返さず、決済の失敗にする

## PaymentCustomer
- ユーザーと、決済会社ごとの顧客 ID の対応。Stripe では `cus_...`。取引・サブスクリプションは決済会社 `provider` を持たず、顧客からたどる

## PaymentSeller
- 商品を売る人と、決済会社ごとの受け取り口座の対応。Stripe では Connect の Express のアカウント `acct_...`。ユーザーと決済会社の組で1つ
- `is_enabled` は、決済会社がその口座での決済を認めているか。Stripe の `charges_enabled`
- 登録 `POST /payment/seller/onboard`・`onboard_seller` は、国/地域が `SELLER_COUNTRIES` にある人なら、どのプランでもできる。今は日本だけで、外れると `error.sellerCountryUnavailable`。口座が無ければ作り、決済会社の登録の画面の URL を返す。登録が終わるか、URL の期限が切れるとマイページ設定に戻る
- 状態 `GET /payment/seller`・`get_seller` は、まだ使えない口座のときだけ決済会社から取り直し、使えるようになっていれば `is_enabled` を保存する。Connect の webhook は使わない。今のプランと国/地域で売れるか `is_available`、口座を登録できるか `can_register`、値段に使う通貨 `currency` も返す

## Product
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

- 売っているかは状態 `status` の `ProductStatus` で表す。販売中 `OnSale` と、止めている `Stopped`。状態を足すときは値を足す。行は消さない
- 有料コンテンツの販売を止めるのは、更新の入力の販売の状態 `sale_status` の `SaleStatus` を `Stopped` にしたとき。新しく買えなくなり `error.saleClosed`、買った人は今までどおり見られる。値段は残るので、もう一度売るときは `OnSale` に戻す。`sale_status` は無料 `Free`・販売中 `OnSale`・止めている `Stopped` の3つで、無料かどうかも値段ではなくこれで決める
- 無料にするのは、`sale_status` を `Free` にしたときで、商品を消す。買った人がいるときは下の「有料コンテンツに共通の決まり」
- メンバーシップは、閉じるときに `Stopped` にする
- 商品のオーナー `owner` は、値段を決め、販売を止める人で、売上も受け取る。User への FK で、空なら MyUs 公式。MyUs 公式の商品はプランだけ
- 名前 `name` は、今はプランだけが使い、プランの名前を入れる。プランの商品は `get_plan_product_data` で種類と名前から引く。プラン以外は空
- 値段を付けられるのは `Plan.is_paid_content` が真のプランで、口座の登録が済んでいる人だけ。メンバーシップは「メンバーシップ」の節
- 通貨と値段の単位は「通貨」の節
- 売る物を増やすときは、`ProductType` に値を足し、`utils/functions/map.py` の `product_media_type`・`product_item_type` と、`domain/product/validation.py` の値段の範囲・払い方に1か所ずつ足す。新しい種類の対象なら、`ProductItem` に外部キーを、`ProductItemType` に値を足す。checkout・webhook は変えない
- 買う `POST /payment/product/checkout`・`create_product_checkout`：`Product` があり、売る物が公開中で、自分が売る物でなく、売る人が垢バンされておらず、チャットなら販売の締め切りを過ぎておらず、今使える購入が無く、売る人の口座が使えるときだけ決済の画面を作る。決済の形と利用料は「商品の責任の所在」。決済が終わると売る物の詳細に戻る
- 決済の metadata に、`product_code` として `Product` の ulid と、`price_ulid` として今の値段の ulid を入れる。webhook はこの2つで `Product` と `Price` を引いて `Purchase` を作る

有料コンテンツに共通の決まり：

- 値段の範囲は [features.md](features.md) の「値段の範囲」。`domain/product/validation.py` が確かめ、範囲の外はメディアごとのエラーにする。例: `error.comicPriceRange`
- `standard_price_max` より高い値段を付けられるのは `Plan.is_high_price` が真のプランだけで、足りなければ `error.highPricePlanRequired`
- プランと口座を確かめるときと、プランを下げたあとの売り方は [features.md](features.md) の「料金プラン」
- 購入した人がいるときは、無料にすることも、投稿を削除することもできない `error.saleStopPurchased`・`error.deletePurchased`。販売を止めることはできる

## ProductItem
- 商品に何が含まれるか。対象ごとの外部キー `channel`・`audio`・`blog`・`comic`・`picture`・`chat` を持ち、1行に1つだけ入れる。1つだけ入るかは DB の制約 `ck_product_item_one_object` で守る
- 単品の商品は1行。まとめ売りは複数行にする予定。domain では対象の種類 `object_type` の `ProductItemType` と `object_id` の組 `ProductItemData` で表す
- 今は単品だけなので、`validate` が1行で、商品の種類に合う対象 `product_item_type` かを確かめる。外れると `error.productItem`
- 商品の種類と対象の ID から商品を探すときは、`FilterOption` の `object_type`・`object_ids` で `ProductItem` をたどる
- 対象を消すときは、先に商品を消す。対象への外部キーは PROTECT

## Price
- 商品の料金・値段。商品 `product`・払い方 `type`・サブスクの間隔 `interval`・`currency`・`amount`・今の値段か `is_active` を持つ。名前は Stripe の Price に合わせた
- 払い方 `type` は、買い切りの `OneTime` と、サブスクの `Recurring`。`interval` は `Recurring` のときだけ `Month`・`Year` を入れ、`OneTime` では空にする
- 商品の種類ごとの払い方は `domain/product/validation.py` の `price_type` が決める。メンバーシップは `Recurring`、ほかは `OneTime`。外れると `error.priceType`・`error.priceInterval`
- 値段を変えても行を書き換えない。Product の repository の `bulk_save` が、今の値段と違えば前の行を `is_active=False` にし、新しい行を足す。同じなら何もしない。1つの商品で `is_active` が真の行は1つ。`ProductData` は、今の値段 `price` と、前の値段 `past_prices` を持つ。値段の版を読む専用のメソッドは持たない
- 商品を消すと値段の行も消える

## PriceExternal
- 値段と、決済会社の Price の ID `external_id` の対応。`Price` の子で、`Product` の集約に入る。`PriceData.externals` に持ち、`ProductInterface` の `bulk_save` が保存する。決済会社と ID から値段を探すときは、`ProductInterface` の `get_ids` の `price_external_id`・`provider` で絞る。値段と決済会社の組で1つ、決済会社と ID の組で1つ
- 作るのはサブスクの値段 `Recurring` だけ。買い切りは決済のたびに値段を送るので作らない
- 値段を保存したときには作らず、最初の決済のときに `get_price_external_id_data` が作る。無ければ決済会社の `create_price` で作り、保存の直前に商品を読み直してから、`ProductInterface` の `bulk_save` で足す。読み直したときに、値段が変わっていたら保存しない。同じ決済会社の ID がすでにあれば、足さない。あればそれを使う。決済会社が落ちていても値段の保存は止まらず、買われない値段の分は作らない
- Stripe では、Product の ID を `prod_` に商品の ulid を付けた形 `stripe_product_id` にして作る。Product の ID を持つテーブルは作らない。名前はメンバーシップならチャンネル名。Price には metadata に `price_ulid` を入れ、作るときの冪等キーも price の ulid にする
- 作れなかったときは、決済の結果を `CheckoutFailedData` にして返す

## PriceNotice
- 値段が替わったことを、契約の人に知らせた記録。契約 `subscription`・新しい値段 `price`・知らせた日時 `notified_at` を持つ。契約と値段の組で1つ
- 月額の料金・値段を変えたら、今の契約者にも新しい値段を当てる。前もって知らせ、値上げは知らせてから30日 `PRICE_NOTICE_DAYS` 後より後の請求から、値下げは次の請求から変える。差し替えは `apply_price_changes`
- 知らせるのは `notify_price_changes`。notifier が1日2回動かす。解約を予約していない加入中か支払の遅れ中の契約で、契約の値段が商品の今の値段と違い、まだ記録が無ければ、メール `registration/email/<言語>/price` を送って記録を残す。メールが送れなければ記録せず、次の回に送り直す
- メールの言語は、ユーザーの国/地域が日本なら日本語、それ以外は英語 `country_locale`。値段の書き方は `price_text`
- メンバーシップは、アプリの通知でも知らせる。送り手はチャンネルの持ち主で、値上げは `PriceUp`、値下げは `PriceDown`。対象は新しい値段 `Price` で、中身にチャンネル名と新しい月額を入れる。プランは送り手のユーザーがいないので、メールだけで知らせる
- 止めた商品 `Stopped` の契約は知らせない
- 差し替える `apply_price_changes`：notifier が知らせた後に動かす。記録があり、値上げなら知らせてから30日たった契約、値下げなら知らせた後の契約を、決済会社の `change_price` で新しい値段に替える。Stripe は日割りをしない `proration_behavior=none` で、次の請求から新しい値段になる。冪等キーは契約と新しい値段の組。Stripe の Price はほかのサブスクと同じく `get_price_external_id_data` で引き、無ければ作る。替えたサブスクリプションは集約に通し、`Subscription.PriceChanged.V1` で契約の `price` が替わる
- Stripe のスケジュール機能は使わない

## Purchase
- 誰がどの `Product` を、どの `Price` で、どの取引で買ったか。`Product` と `Price` に FK を PROTECT で張る。買ったかの判定は `Product` で引く。取引で一意。`checkout.session.completed` の取引の確定で、Transaction の投影が作り、返金されたら消す
- どの値段で買ったかは、決済の metadata の `price_ulid` から、`ProductData` の値段の中を `purchase_price` で選ぶ。値段を変えた後に届いた webhook でも、払った値段が残る。`price_ulid` の無い前の webhook は、支払った日時より前に作られた一番新しい値段にする
- 作るのは取引の投影で、`Purchase` の行は `reproject --projector Transaction` で作り直せる
- 使える期限 `expires_at` が空なら、買ったものはずっと使える。期限を入れるのは、期限つきで売る物だけで、今は有料チャットだけ
- 有料チャットの期限は、webhook で取引を確定するときに `get_purchase_expires_at_data` で決める。チャットに期限 `ends_on` があれば、その日の終わり、つまり次の日の0時。期限が無ければ、支払った日時から30日 `CHAT_PURCHASE_DAYS`
- 同じ人が同じ商品を何度も買える。期限が切れたら買い直せる。webhook の二重の反映は、取引ごとに1つの購入で防ぐ
- その人が今使えるかを確かめるとき、つまり `get_purchase_ids_data` に `user_id` を渡したときは、期限が切れていない購入だけを見る。販売をやめる・削除するときの「買った人がいるか」は、期限に関係なく、一度でも買われていれば止める

## 料金プラン（`myus/domain/payment/plan.py`）
- テーブルではなくコードの定数。Free・Basic・Standard・Premium・Ultimate
- 料金は `Product` に種類 `Plan`・名前をプランの名前にして、`Price` に円で持つ。Free は料金が無いので商品を作らない。FE は `GET /payment/plan` から受け取り、料金を直書きしない。ユーザーガイドにも出すので、ログインしていなくても返す
- Stripe の Price は、ほかのサブスクと同じく `PriceExternal` に持つ。プランの決済・変更のときに `get_price_external_id_data` で引き、無ければ作る
- プランごとの値は [features.md](features.md) の「一覧」にある。決済に関わる項目は `is_paid_content`・`is_high_price`・`is_membership`

料金プランの操作：

- プランの変更 `PUT /payment/subscription`・`change_plan`：Stripe のサブスクリプションの料金を差し替え、Stripe が返したサブスクリプションを集約に通す `Subscription.PriceChanged.V1`。前の `Subscription.PlanChanged.V1` は読むだけで、もう追記しない。すぐに変わり、差額は日割りで次の請求で精算する。Stripe の `proration_behavior=create_prorations`。無料プランへの変更は解約で行う
- 今のサブスクリプションが解約予定かどうかと期間の終わりは `GET /payment/subscription`・`get_subscription` で読む
- 解約 `POST /payment/subscription/cancel`・`cancel_subscription`：まず集約に解約の要求 `Subscription.CancellationRequested.V1` を記録し、そのイベントの ID を冪等キーにして Stripe で期間の終わりの解約を予約する。成功したら Stripe から今のサブスクリプションを取り直して同じように集約に通し、`Subscription` を直接書かない。webhook を待たずに `canceled_at` が入るので、2回目の解約は Stripe を呼ばずに止まる
  - Stripe に断られたら `Subscription.CancellationFailed.V1` を記録する。通信に失敗して結果が分からないときは要求を残し、次の解約で同じ冪等キーを使って呼び直すので、Stripe 側で二重にならない
  - 要求や失敗の記録は、届く順番の判断に使う日時 `last_occurred_at` を変えない
- 解約の取り消し `DELETE /payment/subscription/cancel`・`revoke_cancellation`：解約予定のときだけ受け付け、Stripe の期間の終わりの解約の予約を `cancel_at_period_end=false` で外して、Stripe が返したサブスクリプションを集約に通す。集約は、決済会社の側で解約の日時が空に戻ったら `Subscription.CancellationRevoked.V1` を記録する。Stripe のダッシュボードで取り消したときも同じ
- 支払方法の変更 `POST /payment/method`・`create_payment_method_session`：決済会社が用意する画面に送る。Stripe の Billing Portal を、支払方法の変更だけの流れ `payment_method_update` で開く。変更が終わると決済の画面に戻る
  - 顧客は `PaymentCustomer` でなく、Stripe のサブスクリプションからたどる。checkout のたびに Stripe の顧客ができ、`PaymentCustomer` は最初の1つだけを持つ
  - この画面が変えるのは顧客の既定の支払方法だけで、サブスクリプションに付いた支払方法が優先される。画面を開く前に、サブスクリプションの支払方法を顧客の既定に移してから外す

## Subscription
- 継続課金の状態。顧客・決済会社のサブスクリプション ID・商品・今の値段 `price`・状態・期間を持つ
- 今の値段 `price` は、決済会社の Price の ID `price_external_id` から `PriceExternal` をたどって決める。たどれない前の契約は、商品と契約を始めた日時から `get_subscription_price_data` で決める。集約は値段の ulid `price_ulid` を持ち、投影で `price` にする。`price_ulid` の無い前のイベントでも、投影のときに同じように引き直すので、`reproject` で空にならない
- 料金プランとメンバーシップの両方を持つ。何の契約かは、今の値段 `price` の商品の種類で分かる。売り手は商品のオーナーからたどる
- 料金プランの処理は、`SubscriptionFilterOption` の `product_type` に `Plan` を渡して、プランのサブスクリプションだけを読む。メンバーシップは `Membership` を渡すか、`product_ids` にメンバーシップの商品を渡す。メンバーシップのサブスクリプションは `UserPlan` を変えない
- 集約のイベントの `product_code` は、前のイベントを読むために残す。料金プランはプランの名前、メンバーシップは商品の ulid

サブスクリプションのイベントの反映：

- サブスクリプションのイベントは、まず Subscription 集約に通す。集約は `myus/domain/payment/subscription/` の `state.py`・`event.py`・`decide.py`・`apply.py`、入口は `myus/usecase/payment/subscription/convert.py` の `save_subscription_event_data`
- 集約は決済会社の状態と今の状態を比べて、必要なイベントだけを `es_event` に追記し、追記後の状態を返す
- `Subscription`・`UserPlan` は、この集約の状態から Projector の `project_subscription_data` が同じトランザクションで作る。どの seq まで反映したかを `es_projection_progress` に Projector・集約ごとに1行で保存し、反映済みより進んでいない状態では書かない
- 届く順番の判断は集約だけが行う。画面は今まで通り `Subscription`・`UserPlan` を読む
- 集約の ID は決済会社のサブスクリプションの ID から `stripe:sub_xxx` の形で決めるので、ID を引くためのテーブルは持たない。同じサブスクリプションの最初のイベントが同時に届いても、`es_event` の一意制約でぶつかり、コマンドの再試行で片方にまとまる

## メンバーシップ
- 月額でチャンネルを応援する仕組み。チャンネルごとに1つで、段は1つだけ。月額は `Product` に種類 `Membership`、売る物 `ProductItem` をチャンネルにして持つ
- 開けるのは `Plan.is_membership` が真のプランで、口座の登録が済んでいるチャンネルの持ち主だけ。足りなければ `error.membershipPlanRequired`
- 月額の範囲は [features.md](features.md) の「値段の範囲」で、外れると `error.membershipPriceRange`。通貨は「通貨」の節
- 新しく開く、または閉じたあとにもう一度開くには、チャンネル登録者が1,000人 `MEMBERSHIP_SUBSCRIBER_MIN` 以上いる必要がある。足りなければ `error.membershipSubscriberRequired`。販売中のあいだに登録者が減っても、月額は変えられる
- 設定は `POST /payment/membership`・`save_membership`、状態は `GET /payment/membership`・`get_membership` で読む。月額と、持ち主のプランが下がって新しい加入を止めているか `is_closed`、見ている人が加入中か・解約予定か・期間の終わりを返す
- 加入は `POST /payment/membership/checkout`・`create_membership_checkout`。自分のチャンネルでなく、持ち主のプランで開けて、まだ加入しておらず、持ち主の口座が使えるときだけ決済の画面を作る。月ごとの Price は `PriceExternal` のものを使い、無ければ最初の決済のときに作る。決済の形と利用料は有料コンテンツと同じ。決済が終わるとユーザーページに戻る
- 毎月の支払 `invoice.paid` では、売上 `Sale` に加えて、投稿者への送金を `Transfer` で記録する。送金は `PaymentPaidContentData.transfer_balances` で受け取る
- メンバーかどうかは `get_channel_member_data` で判定する。持ち主と、加入中か支払の遅れ中のメンバーシップがある人がメンバー。詳細の `mediaUser.is_member` で返す
- メンバー限定で有料のものは、メンバーにだけ売る。購入の `create_product_checkout` はメンバーでない人を `error.membersOnly` で断る
- 持ち主のプランが下がって開けなくなると、新しく加入できなくなる `error.membershipClosed`。今のメンバーは、自分で解約するまで続く
- 解約は `POST /payment/membership/cancel`・`cancel_membership`。料金プランと同じく期間の終わりの解約を予約する。解約の本体は料金プランの解約と同じ `cancel_subscription_data`
- 閉じるのは `DELETE /payment/membership`・`delete_membership`。今のメンバーの契約をすべて期間の終わりの解約にし、商品の状態を `Stopped` にする。商品と値段の行は残すので、今のメンバーは期間の終わりまで見られ、webhook も売る人をたどれる。解約に失敗した契約があれば閉じずに `error.cancelFailed` を返す。解約の本体は退会のときと同じ `cancel_memberships_data`
- 持ち主が垢バンされると、新しく加入できず `error.membershipClosed`、今のメンバーの契約は期間の終わりで解約する。[myus.md](myus.md) の「垢バン」
- 閉じたメンバーシップは、メンバーでない人には開いていないものとして返す `get_membership`。新しく加入できず `error.membershipNotFound`
- もう一度開くと `save_membership`、同じ商品の状態を `OnSale` に戻し、月額を決め直せる

## PaymentTransaction
- 1回の請求・支払の取引。顧客・サブスクリプション・値段・売った投稿者・通貨・税率・状態・支払日・請求書の番号を持つ
- 値段 `price` は、確定のイベントの `price_ulid` から決める。無ければサブスクリプションの値段、購入の取引なら購入の値段にする。全体広告の `Advertise` は、取引への外部キー `transaction` で払った取引を持つ
- 売った投稿者 `seller` は、有料コンテンツの購入では商品の持ち主、メンバーシップの支払ではサブスクリプションの商品の持ち主を入れる。料金プランと全体広告では空にする。購入は返金で消えるので、返金の明細も取引から投稿者をたどる
- 金額は持たず、明細 `PaymentLedgerEntry` の合計で表す

取引のイベントの反映：

- 支払・購入・広告の支払・返金のイベントは、まず Transaction 集約に通す。集約は `myus/domain/payment/transaction/`、入口は `myus/usecase/payment/transaction/convert.py` の `save_captured_transaction_data`・`save_refunded_transaction_data`
- イベントは確定 `Transaction.Captured.V1` と返金 `Transaction.Refunded.V1` の2つ。確定は最初の1回だけ、返金は確定のあとに1回だけ記録する。確定の前に返金が届いたらエラーにし、worker の再試行で確定を待つ
- 確定のイベントには、決済会社の顧客の ID・ユーザーの ulid・サブスクリプションの ID・商品のコード・請求書番号・通貨・支払日時を入れる。購入の確定には、買った値段の ulid と、使える期限 `expires_at` も入れる。値段と期限は webhook を受けたときに決め、作り直しても同じ購入になる。サブスクリプションの支払では、そのときの `Subscription` の値段の商品から `product_code` を作り、値段の ulid `price_ulid` も入れる
- `PaymentTransaction` は、集約の状態から Projector の `project_transaction_data` が同じトランザクションで作る。顧客・サブスクリプション・売り手の ID はここで引く。
- 支払の失敗の webhook は、取引を変えないのでイベントにしない。ログだけ残す。ただし、サブスクリプションの1回目の失敗（`attempt_count` が 1）だけ、ユーザーに「お支払いに失敗しました」のメールを送る。再試行の2回目以降は送らない。ボタンは `/setting/payment` を開く。メールが送れなくても、反映は成功にする。古いイベントを流し直したときに、メールが重ならないよう、発生から1日以内のイベントだけ送る。メンバーシップに入ったとき（初めて有効になったとき）の「メンバーシップに入りました」と、自分で解約したときの「解約を受け付けました」も、同じ形で送る。退会のときの解約には送らない
- 集約の ID は決済会社の PaymentIntent の ID から `stripe:pi_xxx` の形で決める

## PaymentLedgerEntry
- 帳簿の明細。符号付きの金額と消費税額で1行ずつ追記する。金額・種類は更新・削除せず、あとから変えるのは入金 `payout` の紐づけだけ
- 金額は入金の通貨の円で持つ。Stripe の残高の取引の金額を使う
- `external_id` は Stripe の残高の取引の ID `txn_...`。売上と決済手数料は同じ ID で、種類で分ける

| 種類 | 金額 | 消費税額 |
|---|---|---|
| `Sale`（売上） | ＋ | 税込の金額から `金額 × 10 / 110` を切り捨て |
| `Refund`（返金） | − | `Sale` と同じ式（符号はマイナス） |
| `Fee`（決済手数料） | − | 0（カードの決済手数料は非課税） |
| `Transfer`（投稿者への送金） | − | `Sale` と同じ式（符号はマイナス） |
| `TransferReversal`（返金に伴う送金の取り消し） | ＋ | `Sale` と同じ式（符号はプラス） |
| `AdShare`（広告の売上の分配） | − | 0 |

`Sale` と `Transfer` の消費税額を足すと、MyUs の取り分の利用料にかかる消費税額になる。

帳簿のイベントの反映：

- 売上・決済手数料・送金・返金・送金の取り消しの明細は、Ledger 集約に記帳する。集約は `myus/domain/payment/ledger/`、入口は `myus/usecase/payment/ledger/convert.py` の `save_recorded_ledger_data`
- 集約は決済会社と会計年度ごとの1つで、ID は `stripe:2026` の形。会計年度は日本時間の1月〜12月で、明細の日時で決める
- イベントは、明細1行の記帳 `Ledger.EntryRecorded.V1`、明細を入金に紐付ける `Ledger.PayoutLinked.V1`、年度を閉じる `Ledger.Closed.V1` の3つ
- 明細は届いた順に関係なく、まだ無いものだけ追記する。同じ明細は2回記帳しない。明細の ID と種類 `txn_xxx:Sale` をキーにする。閉じた年度に記帳しようとするとエラーにし、worker が再試行のあと諦める。入金への紐付けは、閉じた年度にもできる
- 記帳したキーは、同じトランザクションで事実索引 `es_ledger_entry_index` に追記する。`(ledger_id, idempotency_key)` で一意。入金の明細がどの年度の帳簿にあるかを、ここから探す
- 入金が届いたら、`save_linked_ledger_data` が入金の明細の ID を事実索引で探し、見つかった年度の集約ごとに紐付けを記録する
- `PaymentLedgerEntry` は、Projector の `project_ledger_data` が、まだ反映していないイベントを読んで同じトランザクションで作る。取引・入金・受信の記録の ID はここで引く

## PaymentPayout
- 決済会社から銀行口座への入金。金額・入金日・状態を持ち、通帳との照合に使う。どの明細がこの入金に含まれるかは、明細の `payout` で分かる

入金のイベントの反映：

- 入金のイベントは、まず Payout 集約に通す。集約は `myus/domain/payment/payout/`、入口は `myus/usecase/payment/payout/convert.py` の `save_provider_payout_data`
- イベントは、入金が届いた `Payout.Opened.V1` と、状態・着金日・明細の ID が変わった `Payout.Updated.V1` の2つ。古い事実と、何も変わっていない事実ではイベントを生まない
- 状態は、送金前・送金中の `OpenPayout` と、着金・失敗・取り消しの `ClosedPayout`。Stripe では着金のあとに失敗になることがあるので、`ClosedPayout` からの変化も受け付ける
- `PaymentPayout` は、集約の状態から Projector の `project_payout_data` が同じトランザクションで作る。
- 明細を入金に紐付けるのは、Ledger 集約が行う。集約の ID は `stripe:po_xxx`

## 投稿者への支払
destination charge なので、全額がいったん MyUs に入る。
- 単発の決済は `capture_method` を `automatic` にする。Stripe の初めの設定 `automatic_async` では、手数料と送金の記録が支払の数秒あとにでき、`checkout.session.completed` を受けたときに取れない
- 決済のときに、値段から利用料を引いた額が投稿者の口座に送られる。単発の決済は送る額を `transfer_data.amount`、月ごとの決済は割合を `transfer_data.amount_percent` で渡す。1円未満は切り捨てて、MyUs の取り分にする。Stripe は割合から出した額を四捨五入するので、割合は切り捨てた額から出し、値段を変えたときも渡し直す。Stripe の `application_fee` は使わない。送金は MyUs の残高の取引として `Transfer` −で記録する。決済手数料は MyUs が払う
- 返金は画面に作らず、運営者が Stripe のダッシュボードで「送金を取り消す」を選んで行う。送金の取り消しは `TransferReversal` ＋で記録し、その取引の購入を消すので、買った人は有料部分を読めなくなる
- MyUs の取り分は `Sale + Refund + Fee + Transfer + TransferReversal + AdShare`。明細は総額のまま残す

## 広告の売上の分配
全体広告の料金から引いた額の70% `AD_SHARE_RATE` を、投稿者に月ごとに送る。引き方は [myus.md](myus.md) の「予算」。

ログインしている人の再生1回で1.4円、クリック1回で14円になる。残りの30%が MyUs の分で、決済手数料はそこから出す。画像だけの広告の残った予算は MyUs の売上にする。口座の登録も分配も、プランを問わない。

- 対象は、`AdvertiseShareChannel` の `started_at` に日時が入ったチャンネル。その日時より後の `AdvertiseLog` の `amount` だけを数える
- 始まるのは、持ち主がチャンネルの編集画面で「有効にする」を押した時。`POST /payment/advertise/share/channel`・`enable_ad_share_channel` が行を足す。条件を満たし、口座が有効なことが要る。足りなければ `error.adShareConditionRequired`・`error.sellerNotEnabled`
- 状態 `GET /payment/advertise/share/channel`・`get_ad_share_channel` は、今の登録者数と閲覧数、有効にできるか `can_enable`、状態 `status`（`Disabled`・`Enabled`・`Stopped`）、始めた日時を持ち主にだけ返す
- 条件は、登録者100人 `AD_SHARE_SUBSCRIBER_MIN` 以上と、直近90日 `AD_SHARE_VIEW_DAYS` の6つのメディアの閲覧数の合計5,000回 `AD_SHARE_VIEW_MIN` 以上の両方。アーカイブしたチャンネルと垢バンした人のチャンネルは外す
- 一度始めたチャンネルは、数が下回っても続ける
- 持ち主が止めるボタンは無い。違反などで運営者が止めるときは、Django admin の一覧で「広告収益を停止する」を選ぶ。`started_at` が空になり、画面では「停止」と出て、持ち主は有効にできず `error.adShareStopped` になる。まだ締めていない分は分配されない。「停止を解除し、今から有効にする」を選ぶと、その時から始まる。前の月からの繰り越しは送る
- 締めて送るのは `transfer_ad_shares`。毎月10日 `AD_SHARE_TRANSFER_DAY` から、前の月の分を締める。月は日本時間で区切り、終わった月だけを締められる。ユーザーごとに、全部のチャンネルの額を足してから70%を出し、1円未満を切り捨てる
- 締めると `AdvertiseShare` に、分配の額 `amount` と送る額 `transfer_amount` を残す。残した額は、あとから変えない
- まだ送っていない分との合計が1,000円 `AD_SHARE_MIN` に届き、口座が有効なら全額を送る。届かないか、口座がまだ有効でなければ、次の月に繰り越す
- 投稿者は、購入の画面の「広告収益」で月ごとの分配額・送金額・状態を見る。`GET /payment/advertise/share`・`get_ad_shares`
- まだ締めていない今月と前の月は、締めと同じ計算で今までの分配額を出し、`is_estimated` を付けて「見込み」と出す。DB には残さない。今月は、有効なチャンネルがあれば0円でも出す。取り消しや停止で、締めた額が見込みより減ることがある
- 月の表の下に、選んだ月の作品ごとの再生・クリック・分配額を出す。`GET /payment/advertise/share/work`・`get_ad_share_works`。`started_at` より後の、料金から引いた記録だけを数える。1円未満は四捨五入する。運営者が止めたチャンネルの分は出ず、解除しても、止める前の分は出ない
- 垢バンした人の分は、締めも送金もしない。退会した人には、ほかの人と同じように送る
- 送金は Stripe の Transfer を直接作る。`transfer_group` を `ad_share:ユーザーの ulid:月` にし、作る前に同じ組の送金を探して、あれば新しく作らない。冪等キーは `transfer_group` と日付
- Stripe の残高が足りないなどで送れなかった分は、次の回にもう一度送る。冪等キーに日付が入るので、遅くとも次の日には新しい送金として試す
- 送ったら、同じトランザクションで `transferred_at` と、`AdSharePaid` の `PaymentEvent` を残す。worker が帳簿に `AdShare` として記帳する。webhook は使わない
- `AdShare` の明細は、もとの取引が1つに決まらないので、取引 `transaction` を空にする
- 送金を Stripe のダッシュボードで取り消しても、帳簿には記帳されない
- 源泉徴収はせず、インボイスの登録番号が無くても同じ額を送る。調べたことは [research.md](research.md) の「広告の売上を分配するときの税金」

`transfer_ad_shares` は、notifier が1日2回動かす。

- Stripe の自動の入金で残高が無くなると送れない。ダッシュボードの入金の設定で「最小残高」をオンにし、1か月の分配より多い額を残す
- 額を先に見たいときは `transfer_ad_shares --month 2026-12 --dry-run`
- notifier が1か月止まって締め損ねた月は、`transfer_ad_shares --month 2026-12` で締める

## 売上の明細
- 投稿者は、決済の設定の画面で年を選び、自分の売上の明細を CSV でダウンロードできる。口座を登録した人に出し、プランでは絞らない
- `GET /payment/seller/sale?year=2026`・`get_sales`。年の区切りは日本時間。取引の `seller` が自分の `Sale`・`Refund`・`Transfer`・`TransferReversal` を、取引とイベントごとに1行にまとめる
- 列は日時・種類・内容・金額・手数料・売上・通貨。種類は販売か返金、内容はメンバーシップか有料コンテンツ。売上は送金の額の符号を返したもので、手数料は金額から売上を引いた MyUs の利用料
- CSV は FE で作り、BOM を付ける

## 失敗とやり直し
- 支払のイベントが、対象のサブスクリプションより先に届いたときは、反映を失敗にして、worker が次の回にもう一度反映する。返金が取引より先に届いたときも同じ
- 失敗が30回に達したら反映を諦めて `log.error` を出す。10秒ごとなので約5分。原因を直したら `requeue_payment_events` で戻す
- 顧客・取引・明細・イベントは消せない。外部キーは `on_delete=PROTECT` にする

## Stripe のダッシュボードの設定
テスト環境と本番は設定が別なので、それぞれで行う。

- webhook：送り先と、次の 8 つのイベントを選んで作る。連結アカウントのイベントは選ばない
  - 本番の送り先は `https://api.myus.media/api/payment/webhook`
  - `checkout.session.completed`
  - `invoice.paid`
  - `invoice.payment_failed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `charge.refunded`
  - `payout.paid`
- webhook の署名の鍵 `whsec_...` を `STRIPE_WEBHOOK_SECRET` に入れる
- Connect：有効にし、プラットフォームの申請を済ませる。投稿者の口座の登録と送金に使う
- カスタマーポータル：設定を保存する。保存するまで、支払方法の変更の画面を開けない
- Price は手で作らない。最初の決済のときに `get_price_external_id_data` が作る

手元では webhook を作らず、Stripe CLI で流す。

```bash
stripe listen --forward-to 127.0.0.1:8000/api/payment/webhook
```

## 管理コマンド
- `uv run python manage.py process_payment_events`：未反映のイベントを古い順に反映する worker。10秒ごとに繰り返し、`--once` で1回だけ。docker-compose の `myus_worker` で動かす。行をロックしていないので、同時に2つ動かさない
- `uv run python manage.py requeue_payment_events`：反映を諦めたイベントの失敗回数を 0 に戻し、worker がもう一度反映するようにする
- `uv run python manage.py reproject --projector Transaction --confirm`：Projector の進捗を消し、`es_event` にある Transaction の集約から `PaymentTransaction` と `Purchase` を上書きする。行は消さない。worker を止めてから実行する
- `uv run python manage.py reproject --projector Payout --confirm`：Projector の進捗を消し、`es_event` にある Payout の集約から `PaymentPayout` を上書きする。行は消さない。worker を止めてから実行する
- `uv run python manage.py reproject --projector Ledger --confirm`：`PaymentLedgerEntry` と Projector の進捗を消し、`es_event` にある Ledger の集約から作り直す。事実索引は消さない。worker を止めてから実行する
- `uv run python manage.py transfer_ad_shares`：毎月10日から、前の月の分配を締めて送る。`--once` で1回だけ。`--month 2026-12` で締め損ねた月を締め、`--dry-run` も付けると名前と額を出すだけ。同時に2つ動かさない
- `uv run python manage.py close_ledger --provider stripe --year 2026 --confirm`：決済会社の会計年度の帳簿を閉じる。閉じた年度には記帳できない。`--confirm` が無いと何もしない
- `uv run python manage.py reproject --projector Subscription --confirm`：Projector の進捗を消し、`es_event` にある Subscription の集約を最初のイベントの古い順に、`Subscription` へ上書きする。行は消さない。`UserPlan` は状態から上書きする。`--confirm` が無いと何もしない。途中で失敗したら全部元に戻る。worker を止めてから実行する
- `uv run python manage.py export_ledger --from 2026-01-01 --to 2026-12-31`：期間の明細を日本時間の CSV で出す。`--to` の日も含む。列は日時・決済会社・種類・金額・消費税額・通貨・取引 ID・請求書番号・入金 ID・入金日
- `uv run python manage.py export_event_schema`：`PaymentEvent` の `content` と集約のイベントの JSON スキーマを `tests/schema_compatibility/payment_event/`・`es_event/` に書き出す。過去のイベントを読めなくなる変更は書き出さない。どの変更が当たるかは [backend.md](backend.md) の「テスト」

## 別の決済会社を足すとき

1. `myus/utils/enum/payment.py` の `PaymentProvider` に値を足す。DB の `provider` の選択肢も変わるので、マイグレーションを作る
2. `myus/adapter/outbound/payment/<provider>/` に `PaymentInterface` の実装の `provider.py`・`_convert.py` を置く
3. `injectors/module.py` の `provide_payment_providers` の辞書に1行足す
4. `adapter/inbound/payment/router.py` に、その決済会社の webhook の入口を足し、署名を取り出して `verify_webhook(PaymentProvider.XXX, payload, signature)` を呼ぶ。例えば `/payment/webhook/<provider>`
5. キーなどを `config/env.py` と `envs/sample.env` に足す
6. 新しく始める決済をその会社にするなら、`usecase/payment/common.py` の `CHECKOUT_PROVIDER` を変える。ユーザーや契約ごとに選ぶなら、そこを選ぶ処理に置き換える

どの決済会社を使うかは、決済の画面の作成は `CHECKOUT_PROVIDER`、解約は顧客 `PaymentCustomer` の `provider`、webhook は受けたイベントの `provider` で決まる。
