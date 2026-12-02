# ロードマップ（残り）

まだ終わっていないものをここにまとめる。保留・未定・確認待ちのものも含む。終わった項目は消す。

## 決済

決済の今の仕組み・方針・別の決済会社を足す手順は [myus.md](myus.md) の「決済システム」にある。

### 確認が残っているもの

- Stripe のダッシュボードで Connect を有効にし、webhook のエンドポイントに `checkout.session.completed` を足す。テスト環境で、口座の登録 → 記事を有料にする → 別のユーザーで買う → 有料部分が読める → ダッシュボードで「送金を取り消す」付きで返金 → 読めなくなり `TransferReversal` が付く、を確かめる
- テスト環境で、楽曲に 24bit の FLAC のハイレゾ音源を付けて販売する → 別のユーザーで買う → 詳細画面からダウンロードできる → 返金する → ダウンロードできなくなる、を確かめる。あわせて、1GB に近い FLAC を本番の構成で上げ、API の CloudFront の待ち時間で足りるかを確かめる。待ち時間の `origin_read_timeout` は #1641 で申請せずに上げられる上限の120秒にした。#1641 の測り方では 1GB の保存は約16秒なので足りる見込み。足りなければ、ブラウザから S3 に直接上げる形に変える
- Stripe のダッシュボードで4つの Price `STRIPE_PRICE_ID_*` に USD の金額を足す。金額は `domain/payment/plan.py` の `Plan.prices` と同じ 400・800・1200・2400。そのうえで、テスト環境で国/地域が日本以外のユーザーがドルで checkout・プラン変更できるかを確かめる
- Stripe のダッシュボードで Billing Portal の設定を保存し、支払方法の変更から決済の画面に戻ってくるかを確かめる。保存するまでは portal を開けない
- 本物の Stripe のテスト環境で `invoice.paid`・`charge.refunded`・`payout.paid` を通し、取引・明細・入金が正しく作られるかを確かめる
- Stripe CLI で `customer.subscription.*` を送り、`es_event` と `Subscription`・`UserPlan` が正しく作られるかを確かめる

---

## Event Sourcing + CQRS

### 目的

- 決済を、集約・コマンド・イベントを持つ Event Sourcing + CQRS に移す
- 申し込み・解約・送金といった自サービスの操作も事実として残し、外部 API の二重実行を防げるようにする
- イベントの保存形式を版で管理し、何年たっても過去のイベントを読めるようにする

### 今の状態

Phase 1〜5 と Phase 6 の一部は完了した。済んだのは、ES の基盤・保存形式の検査・webhook の受け口と worker・Subscription 集約・解約の要求と結果の記録・Subscription の進捗つきの Projector と `reproject`。今の仕組みは [myus.md](myus.md) の「決済システム」、コードの決まりは [backend.md](backend.md) にある。

checkout を要求と結果に分けることと、Phase 6 の残り・Phase 7 以降は **保留**。進めるときは、その時点の規模と問題を見て Phase ごとに決める。解約で結果が分からないまま残った要求を自動で呼び直す worker は、必要になったら足す。今は次の解約で同じ冪等キーを使って呼び直す。

### 進め方の原則

- 集約は1つずつ移す。移している間も、今の決済は動かし続ける
- 各 PR は独立してマージできる単位に切る。旧テーブルの削除は、読み手を全部移した後にまとめて行う
- 業務判断と状態遷移は純粋な関数にする。時刻・採番・外部 API の応答は呼び出し側が渡し、保存・配信・外部操作も呼び出し側が担う
- 集約の ID は、決済会社の ID など自然に一意に決まるものがあればそれから作る。例：`stripe:sub_xxx`。ID を引くためだけのテーブルは作らない
- 集約やイベントストアのテストは、ドメインと実装が固まるまで書かない
- worker は DB を定期的に読む形で始める。件数が増えたら Redis Streams か SQS を検討する

---

### 全体設計の最終形（参考）

```mermaid
flowchart LR
    Stripe[Stripe] -->|webhook| Inbox[(PaymentEvent<br/>受信の記録)]
    Inbox --> Receiver[Receiver<br/>外の事実をコマンドに変える]
    API[HTTP API] --> Handler[コマンドハンドラ]
    Receiver --> Handler
    Handler -->|replay| Agg[集約]
    Agg -->|新しいイベント| Handler
    Handler -->|1トランザクション| Store[(es_event<br/>es_outbox)]
    Store --> Worker[worker]
    Worker --> Projector[Projector] --> QM[(query model)]
    Worker --> Ext[外部操作 worker] -->|冪等キー| Stripe
    Ext -->|結果のコマンド| Handler
    Reader[Reader] --> QM
```

| テーブル | 役割 | 状態 |
|---|---|---|
| `es_event` | 集約ごとのイベント履歴（追記のみ）。`(aggregate_type, aggregate_id, seq)` 一意 | あり |
| `es_outbox` | 確定したイベントの配信記録 | あり（読む worker は、非同期の Projector が要るときに作る） |
| `es_projection_progress` | Projector・集約ごとの反映済みの seq | あり |
| `es_snapshot` | 集約の状態のキャッシュ | イベントが多い集約（Ledger）で `replay` が遅くなってから足す |
| `es_<集約>_<事実>_index` | 事実索引（一意性・過去の事実への参照）。追記のみ | Phase 7（Ledger）で足す |

| 置き場 | 内容 | 状態 |
|---|---|---|
| `myus/domain/<ドメイン>/<集約>/` | `state.py`・`event.py`・`decide.py`・`apply.py`。I/O を持たない | あり |
| `myus/usecase/es/convert.py` | `handle_command`（集約に書き込む共通の手順） | あり |
| `myus/usecase/<ドメイン>/convert.py` | 集約ごとのコマンド（`payment` の `save_subscription_event_data` など） | あり |
| `myus/usecase/receiver/` | Receiver（外の事実やほかの集約のイベントを受けてコマンドを打つ） | Phase 6 以降 |
| `myus/usecase/<ドメイン>/convert.py` の `project_<集約>_data` | Projector（集約の状態から query model と進捗を書く） | あり。Subscription は顧客の保存などを使うので、import が循環しないよう `usecase/payment/subscription/convert.py` に置いた |
| `myus/usecase/query/` | query usecase と Reader | Phase 6 の残り |

---

### ⏸ checkout を要求と結果に分ける

- Stripe のサブスクリプションは支払が終わってから作られるので、checkout の時点では集約の ID になるサブスクリプションの ID が無く、今の Subscription 集約には載せられない。載せるには checkout 用の別の集約が要るが、checkout の画面は二重に作っても支払われるのは1つだけで、得るものが小さい。有料プランの契約中に新しく checkout できないことは、`create_checkout` で今の `Subscription` を見て止めている
- 進めるときは、解約と同じく要求の EventId を冪等キーにする。解約の形は myus.md の「決済システム」にある

### ⏸ Phase 6 の残り: 非同期の Projector と世代

済んだこと：Subscription の Projector は、追記と同じトランザクションで投影と `last_applied_seq` を保存し、反映済みより進んでいないときは保存しない。`reproject --projector Subscription --confirm` で `es_event` から作り直せる。worker を止め、消してから1つのトランザクションで作る。

- 投影を追記と別に作りたくなったら、`es_outbox` を読む worker を作る。通知は「どの集約に新しいイベントがあるか」だけに使い、イベントはイベントストアから取り直す
- 動かしたまま作り直したくなったら、query model と進捗に世代 `generation` を持たせ、新しい世代を並行して作ってから切り替える
- Phase 7 で取引・帳簿を集約にしたら、`replay_payment_events` を `reproject` に置き換える

### ⏸ Phase 7: 取引・入金・帳簿

- `PaymentTransaction` の `Paid`・`Failed`・`Refunded` と `PaymentPayout` の `Paid` を集約にし、今のテーブルは query model にする
- `Ledger` 集約は決済会社 × 会計年度の `Ledger(provider, fiscal_year)`。年度を閉じたら新しい記帳を拒否する
- 事実索引 `es_ledger_entry_index`：`(ledger_id, idempotency_key)` 一意。同じ明細を2回記帳しようとすると、2回目は重複のエラーになる
- 帳簿の明細の query model を Projector で作り、`export_ledger` をそこから読む
- ブログの有料部分で投影として作った売り手・購入・送金 `Transfer`・`TransferReversal` の明細も、このときに Ledger 集約のイベントに移す

### ⏸ Phase 8: 旧構成の撤去

- `apply_payment_event`・`last_event_at` の比較・`replay_payment_events` を消す
- query model にしなかった旧テーブル・カラムを消す
- 終わったら、決済まわりの usecase が Django ORM・Stripe SDK を直接使わず、`es_event` から全 query model を作り直せる

---

### やらないこと

- **メディア・コメント・フォロー・通知などの CRUD は ES にしない**。履歴に業務上の意味がなく、普通のテーブルで足りる
- **最初から SQS・Kafka などのメッセージ基盤を入れない**。DB の outbox と worker で始め、件数や遅延が問題になってから替える
- **全集約に snapshot を付けない**。Ledger のようにイベントが多い集約で、全件の `replay` が遅くなってから付ける

### リスクと対策

| リスク | 対策 |
|---|---|
| 非同期の投影で、書いた直後に画面へ反映されない | 集約1件の表示は Repository から読む。一覧・集計だけを query model から読む |
| worker が止まって投影や外部操作が進まない | 未処理の件数と最も古い行の時刻をログに出し、閾値を超えたら通知する |
| 1人で進めるには部品が多い | Phase ごとに止めても動く形にしてある |
| イベントの形を変えて、過去のイベントが読めなくなる | 保存したスキーマとの比較（`test_schema_compatibility.py`）で止める |

---

## 料金プランの見直し

検討中。Standard と Premium の違いは、個別広告の数・動画のアップロードの上限・1時間以上のハイレゾの販売・ブログと有料チャットの高い値段・メンバーシップ。Ultimate は Premium と比べて、個別広告が1つ多いだけ。

### 今のプラン

| プラン | 月額 | 中身 |
|---|---|---|
| Free | 0円 | アップロード・コメント・フォローなど。動画は5GBまで |
| Basic | 550円 | シリーズ・プレイリスト2つ・AI 連携・個別広告1つ。動画は10GBまで |
| Standard | 1,100円 | 個別広告2つ・全体広告を隠す・動画の広告を外す・有料コンテンツと有料チャットの販売。動画は20GBまで |
| Premium | 1,650円 | Standard に加えて、個別広告3つ・1時間以上のハイレゾの販売・ブログと有料チャットを50,000円まで・メンバーシップ。動画は30GBまで |
| Ultimate | 3,300円 | Premium と同じで、個別広告が4つ。プランの画面には出していない |

### 決めたこと

- 販売の手数料はプランで変えず、一律にする
- 上のプランほど、売上を伸ばす道具と表現の幅を手厚くする。払うお金で取り分が変わるのではなく、稼ぎやすさが変わる形にする

### 分け方の案

| プラン | 役割 | 中身 |
|---|---|---|
| Standard | 売れる | 有料コンテンツを売れる。基本の統計。今の上限のまま |
| Premium | 売上を伸ばせる | 詳しい分析と売上の明細のダウンロード、セール・クーポン |
| Ultimate | 本業として使える | 運営者がオファーした人だけが入れる。4K、メンバーシップの複数の段、全体広告の割引 |

- 分析は、閲覧と売上の推移、よく売れた作品、どこから来たかなど
- 解像度の上限は、今は 1080p までで全員同じ。上げると保存と配信の費用が増えるので、料金の差の理由になる
- 売上の明細のダウンロードは、今は口座を登録した人の全員が使える。セールは、分析ができてから付ける

### Ultimate はオファーした人だけにする

- プランの画面からは申し込めないままにし、特に活躍している投稿者が現れたときに、運営者からオファーする
- 今は、申し込みの `create_checkout` とプランの変更の `change_plan` が Ultimate を断っている
- 招待の印のような、オファーした人だけが申し込める仕組みは今は作らない。オファーする人が現れてから考える

### 避けること

- 認証の印をお金で売る：本物かどうかの印がお金で買えると、信頼が落ちる
- 見る人の側を不便にする差：見る人が離れる
- 今全員が使える機能を、あとから上のプランだけにする：予約投稿は `published_at` で全員が使えるようなので、プランで分けない

---

## アナリティクス

投稿者が、閲覧数・いいね・コメント・登録者とフォロワーの増減・売上の推移と、よく見られた作品を確かめられる画面。Premium 以上で使える。YouTube の調べは [research.md](research.md) の「YouTube のアナリティクス」にある。日ごとの数を残す `AnalyticsCount`・読む API・画面 `/manage/analytics` と、1つの作品の画面 `/manage/analytics/$type/$ulid`、どこから来たか、ユーザーページの閲覧数、動画とオーディオの視聴時間と平均視聴時間、視聴者維持率は作った。グラフはライブラリを入れず、`parts/Chart` で SVG を描く。

### あとで入れること

- 表示回数とクリック率、新しい視聴者とリピーター

## 投稿者の収益化

最終的な目標。MyUs が大きくなったら、YouTube のように投稿者が稼げるサービスにする。

### YouTube の稼ぎ方と MyUs の今

| YouTube の方法 | MyUs の今 |
|---|---|
| 広告の売上の分配 | ない |
| チャンネルメンバーシップ | ある。チャンネルごとに月額で、メンバー限定の投稿とチャットを作れる。15%の手数料 |
| スーパーチャット | ない |
| 有料の作品の販売 | ある。ブログの有料部分・漫画・ハイレゾ音源・画像・有料チャットを15%の手数料で売れる |
| Premium の売上の分配 | 広告を隠せるプランはあるが、分配はない |

### 大きくするときに要ること

- 投稿者の税金：確定申告やインボイスのために、売上の明細を出せるようにする
- 法律：月ごとの支払では、特定商取引法の表示と、解約の分かりやすさが求められる

### 進める順番の案

1. 全体広告：運営者の売上を作る
2. 広告の売上をお金で分配する：見る人が十分に増えてから
3. お金で贈る投げ銭

---

## 全体広告

全体広告は、サイト全体に出す有料の広告。個人にも出してもらいたいので、問い合わせて個別に見積もる形ではなく、自分で申し込めて安い形にする。申し込み・料金・支払の仕組みは BE にある。決まりは [myus.md](myus.md) の「Advertise」にある。

### あとで入れること

- 審査：運営者が内容を確かめてから公開し、断ったときは返金する。今は払ったらすぐ公開する
- カテゴリーで絞る：何がよく見られているか分かったら、地域と同じく、選んだカテゴリーのメディアにだけ出し、カテゴリーごとの料金を足す
- 表示回数で料金を決める：今は地方ごとの決まった料金と段の倍率で決めている。使う人が増えたら、料金 = 見込みの表示回数 × 表示1,000回あたりの単価にする。見込みは、`ViewLog` に貯めているカテゴリーごと・地方ごとの直近30日の閲覧数から出す。人気のカテゴリや人の多い地域は自動で高くなり、1回あたりの単価はどこでも同じになる
- ログインしていない人の地域：CloudFront で IP アドレスから推定する。スマホの回線は東京や大阪に見えやすいので、ずれることを作成の画面で伝える。推定するならプライバシーポリシーの取得する情報に書き足す
- 取り合いになる枠：カテゴリごと・期間ごとに枠の数を決め、埋まったら申し込めないようにする。いつも埋まるなら運営者が単価を上げる。入札の仕組みは作らない

### 決めていないこと

- 枠の数：同じ期間に載せられる数の上限。今は表示のたびに、見る人の地域を選んだものから1件を選んでいる
- 審査の基準

---

## 親作品と派生作品

ボカロの楽曲から歌ってみた・MV・イラスト・漫画が生まれるように、親作品と、それを使った作品をつなぐ。MyUs の売りの「種類を問わず1か所に置ける」を強める。ニコニコのコンテンツツリーの調べは [research.md](research.md) の「親作品と子作品」にある。決まりは [myus.md](myus.md) の「MediaRelation 親作品と派生作品」にある。

つなぐ・外す・通知・親の一覧・派生作品の一覧は、BE と画面の両方を作った。親は10個まで、承認は要らず、親の投稿者があとから外せる。チャットもつなげるが、有料チャットは今は外している。

### 決めていないこと

- 有料チャットもつなげるようにするか
- 派生の作品を売るときに、親作品の投稿者にも売上を分けるか
- MyUs の外の作品を元にしたいときに、URL などでつなげるようにするか

---

## メディアの一覧の速さ

今は困っていない。一覧が遅いと感じたら、`EXPLAIN` でどこが重いかを確かめてから、次を入れる。一覧を取る処理は `adapter/outbound/db/media/common.py` の `filter_queryset`・`sort_queryset`・`get_ids_queryset` にまとまっている。

### 遅くなったら検討すること

- **like 数を列に持つ**：score で並べるたびに、絞り込みに当たる全行の `Count("like")` を数えている。メディアのテーブルに `like_count` を持たせ、いいねのたびに増減すれば集計が要らなくなる。代わりに、いいねの処理で列の更新が要る

---

## バックエンドの構成

### 残っていること

- 一覧の検索の条件を `Query[SearchIn]` で受ける形にそろえる。作品の `list` は済んだ。残りは作品の `list_me`・広告の `list_me`・ユーザーページの `list_media`・`list_advertise`・`list_follower`・`list_followee`・ホームの `get`

### 決めていないこと

- `domain/es`・`adapter/outbound/db/es`・`usecase/es`・`utils/functions/es.py` の `es` を `event_store` にするか。`es_event` テーブルの名前は変えない
- `usecase/<ドメイン>/core.py` の名前

### やらないこと

- `db/models/` の `users.py`・`common.py`・`master.py` をモデルごとのファイルに分ける

---

## インフラ

構成案は [infrastructure.md](infrastructure.md) にある。Terraform の書き方は rcmr-studio の `infra/aws` に合わせ、個人開発に要らないものは入れない。

### 方針（決めたこと）

- 環境は `prod` の 1 つで始める。`stg` は必要になってから足す
- スタックの state は `infra/aws/prod/{general,common,products/myus}/<名前>/` に分ける
- 通知はメールと Slack に送る。予算・費用の異常・監視のアラームを SNS に送り、Amazon Q Developer in chat applications で Slack に流す。旧名は AWS Chatbot
- NAT Gateway を使わない。EC2 は外から入る経路のない app サブネットに置き、CloudFront の VPC オリジンでつなぐ。外へは fck-nat の NAT インスタンスで出る。RDS は VPC の外に出られない datastore サブネットに置く

### AWS アカウントの今の形

2026-11-19 に次のところまで済ませた。

- AWS の組織は 3 つのアカウントでできている。サービスを置くのは `MyUs`。`MyUs Management Account` は組織と請求、`MyUs Identity Delegated Admin` は Identity Center を持つ
- Identity Center はアカウントへの割り当てを管理できない形で作られたので、手元からは `MyUs` の IAM ユーザー `terraform` のアクセスキーで、MFA を使ってロール `myus-prod-admin` に入る。手順は infrastructure.md の「手元から AWS に入る」。キーは `~/.aws/credentials` の `[myus-terraform]` にあり、作り直すときはキーの説明 `Mac terraform myus-prod` を目印にする
- 管理用のアカウントにある組織の SCP は、アカウントを作ったときに使えるリージョンを `ap-southeast-2`・`us-east-1`・`us-west-2` に絞っていた。`RegionFloor` に `ap-northeast-1` を、`UsEast1Partitional` に `cloudwatch:*`・`sns:*` を手で足した。東京で急に権限のエラーが出たら、AWS に戻されていないかをまずここで見る
- state 用の S3 バケット `terraform-myus-prod` を作り、バージョニングと公開の遮断を有効にした
- `prod/general/iam-role` と `prod/general/cost` を手元から apply した。予算の通知先は運営用の Gmail
- 管理用のアカウントのルートユーザーと、普段「AWS sign-ins」から入るときの AWS Builder ID に MFA を付けた。Builder ID のメールは運営用の Gmail に `+builderid` を付けたもので、回復用のメールは個人のもの
- GitHub に `AWS_ACCOUNT_ID` と `TF_VAR_EMAILS_FOR_COST`・`TF_VAR_EMAILS_FOR_ALARM` を入れ、すべてのスタックを apply した。監視の SNS の確認のメールも、東京と us-east-1 の両方で開いた
- SSM の `/myus/prod/` に、すべてのパラメータの本当の値を入れた。メールは SES の SMTP 用の IAM ユーザー `ses-smtp-myus-prod` を手で作り、その認証情報を入れた。このユーザーに許しているのは `myus.media` から送ることだけ。Stripe はテスト環境の値で、webhook の送り先は `https://api.myus.media/api/payment/webhook`
- パラメータの値を変えるときは `aws ssm put-parameter --profile myus-prod --type SecureString --overwrite --name /myus/prod/<名前> --value '...'` で入れ、デプロイし直す

### Slack の通知の手作業

- Slack のチャンネルを作る。リソースと死活・料金・セキュリティは同じチャンネルでもよい
- 管理用のアカウントの組織の SCP で `chatbot:*` を許す。今は us-west-2・us-east-2 で拒否されていて、ワークスペースの認可も apply も通らない
- AWS のコンソールの Amazon Q Developer in chat applications で、Slack のワークスペースを認可する
- GitHub の secrets に `TF_VAR_SLACK` を入れる。値は `{"workspace_id":"T…","channel_ids":{"resource":"C…","cost":"C…","security":"C…"}}` の形
- プライベートのチャンネルにするときは、チャンネルで `/invite @Amazon Q` を打って招待する

### ドメインとメールの手作業

SES の `myus.media` の DKIM と MAIL FROM は確認済みになっている。

- DMARC は `p=none` で始めている。問い合わせを受けるアドレスを決めたら、報告の宛先 `rua` を足し、届いた報告を見て `p=quarantine` に上げる

### あとで足すこと

- 有料のメディアを CloudFront の署名付き Cookie で守る仕組みは、有料のメディアを出すときに `prod/products/myus/media` に足す

### やらないこと

- Organizations・SCP・Identity Center のコード化
- GuardDuty・Config・Macie・Inspector など、月額がかかる監査系のサービス
- Datadog・Sentry・Tailscale などの外部サービスの Terraform

---

## 本番を始める前の整備（コード以外）

コードの外で、本番を始めるまでに済ませることをまとめる。上から順に進める。インフラの手作業は「インフラ」の章にある。

### ドメイン

`myus.media` を 2026-11-19 に Route 53 Domains で取った。年 50 USD で、自動更新・移管ロック・WHOIS の代理公開を有効にし、連絡先のメールの確認も済んでいる。

商標は J-PlatPat と米国の USPTO で確かめた。日本では「myus」の登録は見つからなかった。米国の「MYUS」は MyUS.com の運営会社のもので、区分は 39 の運送・保管だけなので、投稿サービスの MyUs とは重ならない。ロゴや見た目は MyUS.com に似せない。

### 事業者としての手続き

- 開業届は、アプリの開発の個人事業として出してある。MyUs の売上もこの事業に含めるので、出し直しは要らない
- 青色申告承認申請書と、都道府県の事業開始等申告書を出したかを確かめる。青色申告承認申請書を出していなければ、青色申告にしたい年の3月15日までに出す
- インボイスの適格請求書発行事業者に登録するかを決める。売上が 1,000 万円を超えるまでは任意
- 売上・手数料・送金の記録の付け方と、会計ソフトを決める
- 事業用の銀行口座を作る。Stripe の入金先にする

### 法律まわりの文書

利用規約・プライバシーポリシー・特定商取引法に基づく表記の文案は、画面の `/menu/userpolicy`・`/menu/privacy`・`/menu/commerce` に入れた。利用規約は、アカウント・投稿と著作権・オーディオの投稿・禁止事項・ブログの広告・有料プラン・有料コンテンツ・有料チャット・メンバーシップ・全体広告・AI 連携・免責・規約の変更と準拠法の13条にまとめた。

- 公開する前に、弁護士などの専門家に文案を見てもらう
- 特定商取引法に基づく表記の、販売事業者・運営責任者・所在地・電話番号は「請求があった場合に遅滞なく開示」と書いている。請求が来たときに出せるよう準備しておく
- 問い合わせ・権利侵害の通報の宛先を `support@myus.media` と書いている。受け取り方は「メールと問い合わせ」にある
- 第14条の管轄は「運営者の住所地を管轄する地方裁判所」と書いている。裁判所を具体的に書くかを決める

### 楽曲の権利

利用規約の第3条では、オリジナルの楽曲は、作詞・作曲・演奏・録音に関わった権利者全員の許諾を得たうえで投稿できる。カバー曲は、作者がカバーを自由に許可している楽曲に限って投稿でき、著作権管理団体が管理している楽曲は今は投稿できない。他人の音源を使うことは禁止で、カバーのために作者が配布しているオケだけは使える。ハイレゾの販売は、権利者全員から販売の許諾を得たオリジナルの楽曲だけ。

- 管理団体の楽曲のカバーを受け付けるなら、JASRAC・NexTone とインタラクティブ配信の UGC サービスとしての利用許諾契約を結ぶ。結んだら、第3条を管理団体の楽曲も投稿できる形に直し、契約先の団体を書く
- 契約のあとは、どの楽曲がどれだけ再生されたかを団体に報告する必要がある。投稿のときにカバー曲かどうかと原曲を入力してもらう仕組みが要るかを、契約の内容を見て決める

### Stripe の本番

- 本番のアカウントの審査を出す。サイトに特定商取引法に基づく表記・利用規約・プライバシーポリシーが出ている必要がある
- 明細に出る名前の statement descriptor と、問い合わせ先を設定する
- Connect の本番の申請をする。プラットフォームとしての情報と、投稿者への説明を求められる
- テスト環境での確認は「決済」の章を済ませておく
- 本番を有効にしたら、本番の Price と webhook を作り、SSM の `STRIPE_*` を本番の値に差し替えてデプロイし直す

### メールと問い合わせ

`myus.media` に届くメールは、転送サービスの ImprovMX で運営用の Gmail に転送している。転送するのは `support@` だけ。MX と SPF は `mail` のスタックが作っている。ImprovMX のアカウントは運営用の Gmail で作った。ImprovMX から転送されたメールは、Gmail で迷惑メールに入りやすい。

- 返信は、Gmail の「他のメールアドレスを追加」で `support@myus.media` を足し、SES の SMTP で送る。接続先は `email-smtp.ap-northeast-1.amazonaws.com`・587・TLS。ユーザー名とパスワードは SSM の `EMAIL_HOST_USER`・`EMAIL_HOST_PASSWORD` と同じ。一般の宛先に届くのは、SES の本番利用が通ってから
- SES の本番利用の申請を出す。送るメールの種類と、バウンス・苦情の扱いを書く
- 問い合わせの窓口をサイトのどこに出すかを決める

### アカウントと鍵の管理

- AWS・Stripe・GitHub・ドメインの取得先のアカウントに MFA を付ける
- パスワードと復旧コードをパスワードマネージャーにまとめる
- 運営用のメールアドレスを個人のものと分ける

### 公開の前に

- Google Search Console にドメインを登録し、サイトマップ `https://myus.media/sitemap.xml` を送る。サイトマップと `robots.txt` は `frontend/public/` にある。新しい一覧の画面を足したら、サイトマップにも足す
- 公式の SNS アカウントの名前を押さえる
- 障害のときの告知先を決める
