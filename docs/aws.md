# AWS の設定と管理

本番の AWS で、何をどの値で作り、どう管理しているかの一覧。理由と手順は [infrastructure.md](infrastructure.md)、図は [aws-architecture.html](aws-architecture.html) にある。

## 全体

| 項目 | 値 |
|---|---|
| アカウント | 本番と管理用の2つ。管理用が Organizations と SCP を持つ |
| リージョン | 東京 `ap-northeast-1`。CloudFront の証明書・アラーム・費用だけ `us-east-1` |
| ドメイン | `myus.media` |
| 名前の頭 | `myus-prod` |
| VPC | `10.0.0.0/16` |
| 月の費用 | 約 $100。予算の通知は $140 |

## 管理のしかた

| 何を | どうやって |
|---|---|
| AWS のリソース | Terraform。`infra/aws/prod` の 15 のスタックに分ける |
| 変更を入れる | PR で `infra.yml` が fmt・validate・plan を流す。main に `infra/` の変更がマージされると、全スタックを `stacks.txt` の順に apply する |
| ずれを見つける | `infra.yml` が毎週月曜 9:00 JST に全スタックの plan を流し、差があれば失敗する |
| BE を出す | `deploy.yml` がイメージを作って ECR に push し、`check_schema` で本番の DB を確かめてから、ECS のタスク定義を登録し直してサービスを更新する |
| FE を出す | `frontend.yml` がビルドして S3 に送り、CloudFront のキャッシュを消す |
| GitHub Actions の権限 | OIDC でロールを借りる。鍵は持たない。plan は読むだけ、apply は管理者、デプロイは ECR・ECS・S3 だけ |
| 手元から入る | IAM ユーザー `terraform` の鍵。プロファイルは `myus-prod` |
| 秘密の値 | SSM Parameter Store の `/myus/prod/`。Terraform は入れ物だけを `FIXME` で作り、値は CLI で入れる |
| state | S3 の `terraform-myus-prod`。スタックごとに1つ |

### スタックと apply の順

上から順に apply する。後のスタックは、前のスタックの出力を読む。

| 順 | スタック | 作るもの |
|---|---|---|
| 1 | `common/network` | VPC・サブネット・NAT・セキュリティグループ |
| 2 | `common/parameters` | SSM の秘密の値の入れ物 |
| 3 | `common/ecr` | イメージの置き場 |
| 4 | `common/acm` | CloudFront の証明書 |
| 5 | `general/cost` | 予算と費用の異常の通知 |
| 6 | `general/iam-role` | GitHub Actions のロール・管理者のロール |
| 7 | `general/audit` | CloudTrail・GuardDuty・アカウント全体の守り |
| 8 | `products/myus/media` | メディアのバケットと配信 |
| 9 | `products/myus/frontend` | フロントのバケットと配信 |
| 10 | `products/myus/database` | RDS・バックアップ |
| 11 | `products/myus/compute` | ECS・ALB・API の配信・IVS の録画の設定と再生の鍵・録画のバケット |
| 12 | `products/myus/dns` | Route 53 のレコード |
| 13 | `products/myus/mail` | SES とメールの DNS |
| 14 | `products/myus/monitoring` | アラームと通知の SNS |
| 15 | `common/chatbot` | Slack への通知 |

## ネットワーク `common/network`

| サブネット | CIDR | 置くもの | 外への経路 |
|---|---|---|---|
| public a・c | `10.0.0.0/24`・`10.0.1.0/24` | NAT | インターネット |
| app a・c | `10.0.20.0/24`・`10.0.21.0/24` | ALB・ECS のタスク | NAT を通る |
| datastore a・c | `10.0.10.0/24`・`10.0.11.0/24` | RDS | なし |

| セキュリティグループ | 受けるもの | 送るもの |
|---|---|---|
| `alb` | CloudFront からの 80 | `task` の 8000 |
| `task` | `alb` からの 8000、`task` どうしの Redis 6379 | すべて |
| `database` | `task` からの 3306 | なし |
| `nat` | VPC の中からのすべて | すべて |

- NAT は fck-nat の t4g.nano 1台。NAT Gateway は月 $45 以上なので使わない
- S3 へは無料の Gateway エンドポイントを通し、NAT を通らない

## アプリ `products/myus/compute`

| サービス | 大きさ | 数 | 何をする |
|---|---|---|---|
| `backend` | 0.5 vCPU・1GB | 1 | API と WebSocket。uvicorn :8000 |
| `worker` | 0.25 vCPU・0.5GB | 1 | 決済のイベントを処理する |
| `encoder` | 4 vCPU・8GB・ディスク 100GB | 要るとき | 動画の HLS とオーディオの MP3 への変換。動画かオーディオを作ったときと、編集でファイルを差し替えたときに `backend` がタスクを起動し、変換するものが無くなったら終わる |
| `redis` | 0.25 vCPU・0.5GB | 1 | キャッシュと WebSocket の Channel Layer |
| `notifier` | 0.25 vCPU・0.5GB | 毎日 9 時・21 時 | 期限と値段の変更のお知らせと、垢バンした人の契約の解約と、広告の売上の分配。EventBridge Scheduler が起動する |
| `live` | 0.25 vCPU・0.5GB | 公開するまで 0 | ライブの開始と終了を調べ、上限を超えた配信を止め、録画をアーカイブにする |

| 項目 | 値 |
|---|---|
| クラスター | `myus-prod`。ARM64 の Fargate |
| つなぎ方 | ほかのタスクは Service Connect の `redis:6379` で Redis につなぐ |
| 入口 | CloudFront `api.myus.media` → VPC オリジン → 内部の ALB `myus-api-prod` :80 → `backend` :8000 |
| 待ち時間 | CloudFront 120秒・ALB 120秒・uvicorn の keep-alive 130秒 |
| ヘルスチェック | `/` が 200〜499 なら正常 |
| デプロイ | 新しいタスクがヘルスチェックを通ってから古いものを止める。起動できないときや、更新のあとに API が応答しないときは前の版に戻す |
| 環境変数 | タスク定義の `secrets` で `/myus/prod/` を渡す。値を変えたらデプロイし直す |
| ログ | CloudWatch Logs の `/ecs/myus-prod` に 30 日 |
| 入る | `backend` だけ ECS Exec を有効にしている |

## データ `products/myus/database`

| 項目 | 値 |
|---|---|
| DB | RDS for MySQL `db.t4g.micro`。シングル AZ |
| バージョン | 9.7 |
| 容量 | gp3 20GB。50GB まで自動で増える。暗号化あり |
| 文字 | `utf8mb4`・`utf8mb4_unicode_ci`。`sql_mode` は strict |
| 消すのを防ぐ | `deletion_protection` あり |
| メンテナンス | 日曜 4:00〜5:00 JST |
| DB のユーザー | アプリは `myus`、手元で読むのは `myus_readonly`。パスワードは Terraform が作って SSM に置く |

| バックアップ | 時刻 | 残す期間 |
|---|---|---|
| RDS の自動バックアップ | 毎日 3:00〜4:00 JST | 7 日 |
| AWS Backup の日ごと | 毎日 5:00 JST | 35 日 |
| AWS Backup の月ごと | 毎月 1 日 5:00 JST | 7 年 |

## ファイルと配信 `products/myus/media`・`products/myus/frontend`

| バケット | 中身 | 配信 |
|---|---|---|
| `myus-prod-frontend` | フロントのビルド | CloudFront `myus.media`・`www.myus.media` |
| `myus-prod-media` | 公開のメディア。動画の HLS・画像・標準のバナーとアイコン | CloudFront `media.myus.media` |
| `myus-prod-hires` | 販売するハイレゾ音源 | 配信しない。署名付き URL で、ダウンロードは 5 分、再生は 1 時間。ダウンロードの zip は `download/` に作り、1日で消す |
| `myus-prod-picture` | 販売する画像の原寸 | 配信しない。1 時間の署名付き URL。ダウンロードの zip は `download/` に作り、1日で消す |
| `myus-prod-comic` | 漫画のページ | 配信しない。1 時間の署名付き URL |
| `myus-prod-live-recording` | ライブの録画。7 日で消す | 配信しない |

- どのバケットも公開を止め、CloudFront からは OAC だけで読む
- 途中でやめた分割のアップロードは 7 日で消す。古い版は 30 日で消す
- 公開のメディアは、`myus.media`・`www.myus.media` からの PUT と読み込みを CORS で許す
- 公開のメディアには 1 年の `Cache-Control` を CloudFront Functions の `media/cache.js` で付ける
- 動画とオーディオのトークンは、`media/token.js` が KeyValueStore の `myus-media-prod` の鍵で確かめる。トークンの無い URL は、`images/`・`videos/advertise/`・`static/` だけを通す
- フロントは `frontend/ogp.js` が `www.myus.media` を 301 で移し、クローラーを OGP の API に向ける。無いパスは 404
- フロントのセキュリティのヘッダーは `frontend/csp.tf` で付ける。CSP は `Content-Security-Policy-Report-Only` で、止めずに Sentry へ報告だけを送る。画面から新しい外の接続先を使うときは、`csp.tf` の一覧に足す

## イメージ `common/ecr`

| 項目 | 値 |
|---|---|
| リポジトリ | `myus-backend`。backend・worker・encoder・notifier・live が同じイメージを使う |
| タグ | コミットの SHA。上書きできない |
| 検査 | push のたびに脆弱性を調べる |
| 掃除 | タグの無いイメージは 1 日で消し、古いものは決めた数だけ残す |

## 名前とメール `products/myus/dns`・`products/myus/mail`・`common/acm`

| 名前 | 向き先 |
|---|---|
| `myus.media`・`www.myus.media` | フロントの CloudFront |
| `api.myus.media` | API の CloudFront |
| `media.myus.media` | メディアの CloudFront |

- 証明書は ACM の `us-east-1` で作り、DNS で確かめる
- メールは SES で `noreply@myus.media` から送る。SPF・DKIM・DMARC・MAIL FROM を Route 53 に置く。バウンスと苦情は SNS からメールで通知する。本番利用は 2026-12-22 に通り、1日 50,000 通・毎秒 14 通まで送れる
- 届くメールは ImprovMX で運営の Gmail に転送する。転送するのは `support@` だけ

## 監視と通知 `products/myus/monitoring`・`general/cost`・`common/chatbot`

| アラーム | 鳴るとき |
|---|---|
| `myus-prod-alb-healthy-host` | ヘルスチェックを通る `backend` が 3 分続けて 0 |
| `myus-prod-ecs-<サービス>-memory` | ECS のサービスのメモリが 3 分続けて 90% 以上 |
| `myus-prod-rds-cpu` | RDS の CPU が 80% 以上 |
| `myus-prod-rds-free-storage` | RDS の空きが 2GB 以下 |
| `myus-prod-api-5xx` | API の CloudFront の 5xx が 5% 以上。`us-east-1` |
| `myus-prod-error` | アプリがエラーのログを出した。5 分に 1 件以上 |
| `myus-prod-worker-alive` | `worker` の生存ログが 10 分続けて無い |
| `myus-prod-payment-event-pending` | 反映していない決済のイベントが 100 件以上のまま 5 分続く |
| 予算 | 月 $140 に対して、使った額が 80% を超えたとき、月末の見込みが 100% を超えたとき |
| 費用の異常 | ふだんより $5 以上多い |

| 届け先 | 届くもの |
|---|---|
| メール | すべて |
| Slack の `dev-infra-alert` | アラームと GuardDuty の検出 |
| Slack の `dev-infra-cost-alert` | 予算と費用の異常 |
| Sentry | アプリのエラー。AWS は通さない |

## 守り `general/audit`・`general/iam-role`

| 項目 | 設定 |
|---|---|
| CloudTrail | 全リージョンの操作を S3 の `myus-prod-cloudtrail` に 1 年残す |
| GuardDuty | 東京で動かし、S3・RDS のログインを見る。中以上の検出を通知する |
| IAM Access Analyzer | 外から使えるリソースが無いかを見る |
| アカウント全体 | 新しいディスクの暗号化、S3 とスナップショットの公開の遮断 |
| ロール | `github-actions-terraform-plan`・`github-actions-terraform-apply`・`github-actions-deploy`・`myus-prod-admin` |

## Terraform の外で手で決めたもの

| 項目 | どこで | 中身 |
|---|---|---|
| Organizations・SCP | 管理用のアカウント | SCP が使えるリージョンを絞る。`RegionFloor` に `ap-northeast-1`・`chatbot:*`・`iam:PassRole` を足してある |
| state のバケット | 本番 | `terraform-myus-prod`。版を残す |
| 秘密の値 | 本番の SSM | Stripe の鍵・SECRET_KEY など。CLI で入れる |
| SES の SMTP のユーザー | 本番の IAM | `ses-smtp-myus-prod`。`myus.media` から送ることだけ許す |
| Slack | 本番の Amazon Q Developer in chat applications | ワークスペースを一度だけ認可し、2 つのチャンネルに `/invite @Amazon Q` で招待してある |
| ImprovMX | 外のサービス | `support@myus.media` を Gmail に転送する |
