# MyUs インフラ構成（AWS）

[目次](index.html)

本番インフラの構成。

- Terraform は `infra/aws/` にある
- 残りの作業は [roadmap.md](roadmap.md) の「インフラ」にある
- 図にしたものは [aws-architecture.html](aws-architecture.html) にある。同じ中身を claude.ai のアーティファクト https://claude.ai/artifact/YPksTsPwxBfxxto7enMKoE として公開している
- 構成を変えたらこの md と aws-architecture.html を一緒に直し、アーティファクトも同じ URL で出し直す

## アプリの構成

| 領域 | 現状 |
|---|---|
| フロントエンド | Vite + React（SPA）。ビルドしたファイルを S3 に置き、CloudFront から `myus.media`・`www.myus.media` で配信する |
| バックエンド | Django 6.1 + django-ninja。ASGI で HTTP と WebSocket（Channels）を処理する。本番は uvicorn で動かす。daphne は受け取ったファイルを丸ごとメモリに載せるので、大きいファイルを上げるとメモリの上限を超える。uvicorn は少しずつ渡し、Django がディスクの一時ファイルに書く。docker-compose では `runserver`（daphne が入っているので ASGI で動く）で `myus_backend:8000` を起動している |
| DB | MySQL 9.7（開発は docker-compose のコンテナ、本番は RDS） |
| キャッシュ・Channel Layer | Redis 8（開発も本番も docker compose のコンテナ） |
| メディア | 開発は `MEDIA_ROOT` のローカルディスクに置く。本番は `config/settings/prod.py` で `django-storages` を使って S3 に保存し、CloudFront の `MEDIA_DOMAIN` から配信する。接続先は `AWS_STORAGE_BUCKET_NAME`・`AWS_S3_REGION_NAME`・`MEDIA_DOMAIN`。S3 へは EC2 のロールで書くのでキーは要らない |
| 配信しないメディア | 販売するハイレゾの FLAC は `HIRES_BUCKET_NAME` のバケットに置き、5分だけ使える署名付き URL で渡す。`STORAGES["private"]` を使う。画像の投稿の画像は変換せずに `PICTURE_BUCKET_NAME` のバケットに置き、1時間だけ使える署名付き URL で見せる。原寸を買った人にも同じファイルを渡し、一覧のサムネイルだけは縮めて公開のバケットに置く。漫画のページは `COMIC_BUCKET_NAME` のバケットに置き、1時間だけ使える署名付き URL で渡す |
| 決済 | Stripe（webhook あり） |
| 非同期処理 | 決済の反映の `worker`、動画とオーディオの変換の `encoder`、有料チャットの期限と値段の変更を知らせる `notifier`。どれも DB を定期的に読む。一覧は [architecture.md](architecture.md) の「worker による非同期の処理」 |
| メール | 開発は `console.EmailBackend`（送信されない）。本番（`config/settings/prod.py`）は SMTP で送る。接続先は `EMAIL_HOST`・`EMAIL_PORT`・`EMAIL_HOST_USER`・`EMAIL_HOST_PASSWORD`、送信元は `EMAIL_FROM` |

CI のワークフローは [architecture.md](architecture.md) の「静的解析・CI」、デプロイと Terraform のワークフローはこのページの「構成要素」と「運用ルール」にある。

---

## 方針

**「フェーズ 1 で小さく安く本番化し、ユーザーが増えたらフェーズ 2 へ移行する」** 二段階の構成にする。

- リージョンは **東京の ap-northeast-1**
- インフラはすべて **Terraform** で管理し、フェーズ 2 への移行もコードの差し替えで行う
- フロントも **S3 + CloudFront** で配信する。SPA はビルドしたファイルを置くだけなので、外のサービスを増やさずに AWS と Terraform にまとめる
- あとから移すとデータの移行が大変なので、メディアは最初から **S3 + CloudFront** に置く

---

## フェーズ 1：小さく本番化（月 $50〜55 目安）

今の本番の構成。図は下の「構成図」にある。

### 構成要素

| 用途 | サービス | 内容 |
|---|---|---|
| DNS | **Route 53** | `myus.media`・`www.myus.media` はフロント、`api.myus.media` は API、`media.myus.media` はメディア |
| フロント配信 | **S3** + **CloudFront** の OAC | `prod/products/myus/frontend` |
| API の入口 | **CloudFront** + **ACM** | TLS を終える |
| オリジンの待ち時間 | **CloudFront** | オリジンの応答を待つのは120秒で、申請せずに上げられる上限に合わせた |
| ネットワーク | **VPC**・**NAT インスタンス**・**S3 の Gateway エンドポイント** | EC2 は外から入る経路のない `app` サブネットに置き、パブリック IP を持たない |
| API・WebSocket | **EC2 t4g.small**（ARM・2vCPU・2GB） | `compute/deploy/compose.yml` で動かす |
| キャッシュ・Channel Layer | EC2 上の **Redis コンテナ** | フェーズ 1 では ElastiCache を使わずにコストを抑える |
| DB | **RDS for MySQL db.t4g.micro**。シングル AZ・gp3 20GB | 容量は 50GB まで自動で増える |
| メディア保存 | **S3** | `django-storages[s3]` の `S3Storage`（`config/settings/prod.py` の `STORAGES`） |
| メディア配信 | **CloudFront**（OAC） | HLS（`.m3u8`・`.ts`）と画像を配信する |
| メール | **SES** | SMTP の設定のまま、接続先を SES の SMTP（`email-smtp.ap-northeast-1.amazonaws.com`）にしている |
| シークレット | **SSM Parameter Store**（SecureString） | Stripe キー・JWT シークレットなど |
| デプロイ | **GitHub Actions** → **ECR** → EC2（SSM Run Command） | 認証は OIDC で行う（アクセスキーを使わない） |
| 監視 | **CloudWatch**（Agent・Alarms）+ **AWS Budgets** | `prod/products/myus/monitoring` が、EC2 のステータスチェック・CPU クレジット・メモリとディスクの使用率（CloudWatch Agent が送る）、RDS の空き容量・CPU、API の CloudFront の 5xx の割合にアラームを付け、SNS からメールで通知する |
| Slack への通知 | **Amazon Q Developer in chat applications**（旧 AWS Chatbot） | `prod/common/chatbot` が、監視と費用の SNS を Slack のチャンネルにつなぐ |
| 監査と検知 | **CloudTrail**・**GuardDuty**・**IAM Access Analyzer** | `prod/general/audit` が作る |

#### フロント配信

- `myus.media`・`www.myus.media` で配信する
- SPA なので、`/` と S3 に無いパスには `index.html` を返す

#### API の入口

- WebSocket にも対応している
- 月 $20 以上かかる ALB を使わずに HTTPS 化できる
- オリジンは無料の CloudFront の **VPC オリジン**で、プライベートサブネットの EC2 に直接つなぐ
- WebSocket も VPC オリジンを通る
- EC2 の SG の 80 番は、CloudFront のマネージドプレフィックスリストからだけ許可する
- EC2 に証明書を置かないので、CloudFront → EC2 は 80 番の HTTP になる
- 暗号化が要るようになったら ALB か EC2 側の TLS を足す

#### オリジンの待ち時間

- この待ち時間にアップロードを送る時間は入らず、送り終えてから返事が来るまでだけを数える
- 動画は受け取ったあとに一時ファイルへの書き写しと S3 への保存をするので、上限の 5GB では約80秒かかる

#### ネットワーク

- 外への通信（Stripe API・SES の SMTP・ECR・SSM・CloudWatch・Docker Hub・dnf・GitHub）は、パブリックサブネットの NAT インスタンス（fck-nat の AMI・t4g.nano）を通る
- NAT Gateway は月 $45 以上かかるので使わない
- S3 への通信と ECR のイメージの層は、無料の Gateway エンドポイントで NAT を通らずに S3 に行く
- NAT インスタンスは 1 台なので、止まると EC2 から外に出られなくなる（API は CloudFront から届くので受け付けは続く）
- RDS は外への経路のない `datastore` サブネットに置く

#### API・WebSocket

- `backend`（uvicorn。HTTP と WS）・`worker`（決済のイベントの反映）・`encoder`（動画の HLS 変換・オーディオの MP3 変換）・`redis` の 4 コンテナが常に動く
- 有料チャットの期限の通知 `notifier` は常には動かさず、タイマーが1日2回起動する

#### DB

- 自動バックアップの 7 日とパッチ適用を任せる
- 長く残すバックアップは AWS Backup で取る。下の「DB のバックアップと戻し方」を見る
- パスワードは Terraform の ephemeral な `random_password` で作り、RDS の `password_wo` と SSM の `/myus/prod/MYSQL_PASSWORD` の `value_wo` に同じ値を入れる。state には残らない

#### メディア保存

- バケットは非公開にし、EC2 のロールで書く
- 動画は、API がマルチパートのアップロードを始めて署名付き URL を渡し、ブラウザから S3 に分けて直接上げる。API の CloudFront の待ち時間と、1回で送れる 5GB の上限を超えるため
- 公開のメディアのバケットには `myus.media`・`www.myus.media` からの PUT を許す CORS を付ける
- 途中でやめた分割は7日で消える
- EC2 のロールには、取り消すための `s3:AbortMultipartUpload` も許す

#### メディア配信

- 有料のものは配信しないバケットに置き、署名付き URL で渡す
- 動画のプレーヤーは HLS をスクリプトで読むので、`myus.media`・`www.myus.media` からの読み込みに `Access-Control-Allow-Origin` を返す
- 要求のヘッダーはすべて許す
- 管理ポリシーの `Managed-SimpleCORS` は、Chrome が付ける `priority` などのヘッダーがあると返さないので使わない

#### メール

- `django-ses` は使わない
- 今はサンドボックスで、一般の宛先に送るには本番利用の申請が要る
- SPF・DKIM・DMARC・MAIL FROM は `mail` のスタックが Route 53 に作る
- SES は送るだけなので、`myus.media` に届くメールは転送サービスの ImprovMX で運営用の Gmail に転送する（MX も `mail` のスタックが作る）
- 転送するのは `support@` だけで、転送されたメールは Gmail で迷惑メールに入りやすい

#### シークレット

- EC2 の IAM ロールで読み取る
- デプロイのときに `deploy.sh` が `/myus/prod/` を読んで `django.env` を作る

#### デプロイ

- `.github/workflows/deploy.yml` が arm64 のイメージを buildx で作って ECR に push し、ライブラリの層は GitHub Actions のキャッシュで使い回す
- SSM Run Command で `compute/deploy/` の `compose.yml`・`deploy.sh` を EC2 に送って実行し、`docker compose pull` と `up -d` で入れ替える
- `deploy.sh` はあわせて systemd のタイマー `myus-notify-chat-expiring.timer` を入れ、毎日 9 時と 21 時に `docker compose run --rm notifier` を動かす
- フロントは `frontend.yml` が main でビルドし、`assets/` は長くキャッシュし、それ以外は毎回確かめるようにして S3 に送り、キャッシュを消す

#### 監視

- CloudFront のメトリクスは us-east-1 にあるので、5xx のアラームと SNS のトピックは us-east-1 にも作る
- 予算（月 $60）の超過と費用の異常は、`prod/general/cost` がメールと us-east-1 の SNS で通知する

#### Slack への通知

- 通知はリソースと死活・料金・セキュリティの 3 種類で、それぞれにチャンネルの ID を決める
- ID が同じものは 1 つの設定にまとめる
- 今はリソースと死活・セキュリティを同じチャンネルに、料金を別のチャンネルに送っている
- アプリのエラーは Sentry から BE と FE で別のチャンネルに直接送る
- メールの通知もそのまま残す
- ワークスペースとチャンネルの ID は `TF_VAR_slack` で渡す

#### 監査と検知

- CloudTrail は全リージョンの管理イベントを S3 の `myus-prod-cloudtrail` に1年残す
- GuardDuty は東京だけで動かし、S3 と RDS のログインも見る
- 重要度が中以上の検出は、監視のセキュリティの SNS からメールと Slack に届く
- us-east-1 は SCP で GuardDuty を使えないので入れない
- あわせて、新しいディスクの既定の暗号化と、EBS のスナップショットと S3 の公開の遮断を、アカウント全体にかける

### HLS 変換・MP3 変換の分離

- アップロードされたら、API はファイルを S3 に置いて **動画・オーディオを変換前のまま保存するだけ**にする。`encode_status` は `Encoding` になる
- `encoder` コンテナの `encode_videos` が DB を定期的に読み、1回のループで動画とオーディオの両方を処理する
- 変換前のファイルを S3 から一時フォルダに取り出して変換し、結果を S3 に置く。変換の決まりは [myus.md](myus.md) の Video・Audio の節
- `encoder` には `cpus: "1.0"` で CPU の上限を付け、同じ EC2 の API への影響を抑える
- メモリが 2GB しかないので、コンテナごとにメモリの上限 `mem_limit` を付け、EC2 に 2GB のスワップを置いている。1 つのコンテナが使いすぎても、そのコンテナだけが落ちて `restart: always` で上がり直し、OS ごと固まらない
- 1日に数回だけ動けばよい処理は、常に動くコンテナにしない。compose の `profiles: [job]` のサービスにして `up` では起動せず、systemd のタイマーから `docker compose run --rm` で起動して終わらせる。有料チャットの期限と値段の変更を知らせる `notifier` がこの形

### コスト目安（東京リージョン・月額）

| 項目 | 目安 |
|---|---|
| EC2 t4g.small + EBS 30GB | $18 |
| NAT インスタンス t4g.nano + EBS 4GB | $4 |
| パブリック IPv4（1 個・NAT インスタンス） | $4 |
| RDS db.t4g.micro + 20GB | $20 |
| S3（100GB） | $3 |
| CloudFront | 無料枠（月 1TB）内なら $0 |
| Route 53・SES・SSM・CloudWatch | $2〜5 |
| **合計** | **約 $50〜55** |

※ 料金は目安。正確な金額は AWS Pricing Calculator で確認する。

---

## フェーズ 2：成長期の構成（月 $200〜300 目安）

次のどれかに当てはまったら移行する。

- EC2 1 台の CPU・メモリが常に逼迫している。特に HLS 変換
- ダウンタイムを許容できなくなった。有料プランのユーザーが増えたときなど
- WebSocket の同時接続数が増えた

```mermaid
flowchart LR
    User[ユーザー]
    CF_FRONT[CloudFront<br/>フロント]
    WAF[WAF]
    CF_API[CloudFront]
    CF_MEDIA[CloudFront<br/>署名付き Cookie]
    subgraph VPC[VPC（マルチ AZ）]
        ALB[ALB]
        API[ECS Fargate<br/>api（gunicorn）]
        WS[ECS Fargate<br/>ws（uvicorn）]
        WORKER[ECS Fargate<br/>worker]
        RDS[(RDS MySQL<br/>Multi-AZ)]
        REDIS[(ElastiCache<br/>Valkey)]
    end
    SQS[SQS + DLQ]
    MC[MediaConvert]
    S3[(S3)]
    EB[EventBridge<br/>Scheduler]

    User --> CF_FRONT --> S3
    User --> WAF --> CF_API --> ALB
    ALB -->|/api| API
    ALB -->|/ws| WS
    User --> CF_MEDIA --> S3
    API --> RDS
    WS --> REDIS
    API --> REDIS
    API -->|outbox| SQS --> WORKER
    S3 -->|アップロード| MC -->|HLS| S3
    MC -->|完了通知| SQS
    EB -->|予約公開| SQS
```

### フェーズ 1 からの変更点

| 項目 | フェーズ 1 | フェーズ 2 |
|---|---|---|
| 実行環境 | EC2 1 台 | **ECS Fargate**（`api` / `ws` / `worker` の 3 サービス、オートスケール） |
| 入口 | CloudFront → EC2 | CloudFront + **WAF** → **ALB**（パスで `api` / `ws` に振り分け） |
| DB | RDS シングル AZ | RDS **Multi-AZ**（さらに伸びたら Aurora MySQL Serverless v2） |
| Redis | EC2 上のコンテナ | **ElastiCache for Valkey** |
| 非同期処理 | `worker`・`encoder`・`notifier` が DB を定期的に読む | **SQS** と DLQ → `worker` |
| 動画変換 | ffmpeg（`encoder` コンテナ） | **MediaConvert**（S3 へのアップロードをきっかけに実行、ABR 対応） |
| 有料のメディア | 配信しないバケットと署名付き URL | CloudFront の **署名付き Cookie** |
| 予約公開（`published_at`） | 定期処理は持たない。一覧・詳細・通知を取るときに `published_at` が今より前のものだけに絞る | **EventBridge Scheduler**（公開の瞬間に通知を送るなど、その時点で処理が要るようになったら） |
| 不適切コンテンツ対策 | なし | **Rekognition** のモデレーション（任意） |

### NAT Gateway を避ける工夫

NAT Gateway は 1 個で月 $45 以上かかるため、フェーズ 1 では fck-nat の NAT インスタンスで外に出ている。フェーズ 2 でも、次の組み合わせで NAT Gateway を後回しにできる。

- Fargate タスクも `app` サブネットに置き、今の NAT インスタンスと S3 の Gateway エンドポイントを使い続ける
- 通信が増えて NAT インスタンスが細くなったら、ECR・SSM・SQS・CloudWatch Logs の VPC エンドポイントを足すか、NAT Gateway に替える。VPC エンドポイントは 1 個で月 $8 ほどかかる

---

## IaC（Terraform）

### ディレクトリ構成

rcmr-studio の `infra/aws` と同じ形にする。ディレクトリ 1 つが 1 つの state になり、これをスタックと呼ぶ。

```
infra/
├── .gitignore
└── aws/
    ├── modules/              # 使い回すモジュール。vpc・ecr・cloudfront-oac・ssm-secrets-parameters・cost・github-actions
    └── prod/
        ├── variables.tf      # 環境の共通パラメータの params
        ├── outputs.tf
        ├── stacks.txt        # plan・apply するスタックの順
        ├── common/           # 環境の共通基盤。network・parameters・ecr・acm・chatbot
        ├── general/          # アカウント全体にかかるもの。cost・iam-role・audit
        └── products/
            └── myus/         # MyUs のリソース。media・frontend・database・compute・dns・mail・monitoring
```

- 環境は `prod` の 1 つで始める。`stg` は必要になってから `prod` と同じ形で足す
- 各スタックは `module "params" { source = "../../" }` で params を読み、`local.p = module.params.params` として使う。`source` はスタックの深さに合わせる
- ほかのスタックの値は `terraform_remote_state` で outputs から読む

### 運用ルール

- state は S3 の `terraform-myus-prod` に保存し、`key` はスタックのパスにする。例は `general/cost/terraform.tfstate`。ロックには `use_lockfile = true` を使い、DynamoDB は使わない
- provider のバージョンは `version = "6.x.y"` の形で固定する
- provider の `default_tags` に `Env`・`Product`・`ManagedBy = "terraform"` を付ける
- AWS CLI のプロファイルは params の `profile` の `myus-prod`
- 公開リポジトリなので、メールアドレスなど公開したくない値は params に書かない。スタックの `variable` にして、Git 管理外の `terraform.tfvars` か `TF_VAR_<名前>` で渡す
- 公開リポジトリは Actions のログも公開されるので、公開したくない `variable` には `sensitive = true` を付けて plan に出さない
- `.github/workflows/infra.yml` で、PR では全スタックの `fmt`・`validate`・`plan`、main にマージされたら全スタックの `apply` を流す。plan の結果はジョブのログで見る。`infra/` を変えていなくても、Actions の画面から main で手動実行すれば `apply` を流せる。最初の構築などで使う
- スタックは `infra/aws/prod/stacks.txt` の順に plan・apply する。ほかのスタックの outputs を読むスタックは、読まれる側より後に書く。スタックを足したら `stacks.txt` にも足す。足し忘れは `check` で止まる
- コンソールでの手作業による変更は禁止する。`infra.yml` が毎週月曜 9:00 JST に main で全スタックの `plan` を流し、コードと AWS に差分があればジョブを失敗させる。GitHub の失敗の通知で気づく。plan のロール `github-actions-terraform-plan` は、そのために main からも使えるようにしている

### コード化しないもの（手作業）

| 項目 | 対応 |
|---|---|
| AWS アカウントの作成・ルートユーザーの MFA・請求設定 | 最初に一度だけ手作業で行う |
| AWS の組織・SCP・Identity Center | 管理用のアカウントで手作業で行う。SCP は使えるリージョンを絞っていたので、`RegionFloor` に `ap-northeast-1` を、`UsEast1Partitional` に `cloudwatch:*`・`sns:*` を手で足した。東京で急に権限のエラーが出たら、AWS に戻されていないかをまずここで見る |
| state 用の S3 バケット（`terraform-myus-prod`） | 手作業で作り、バージョニングを有効にする |
| 環境変数の値 | 入れ物（`prod/common/parameters` の `/myus/prod/<名前>`）だけを Terraform で `FIXME` の値で作り、本当の値は `aws ssm put-parameter --profile myus-prod --type SecureString --overwrite --name /myus/prod/<名前> --value '...'` で入れ、デプロイし直す。Git にも state にも残らない（`value_wo`）。DB のパスワードは `prod/products/myus/database` が作って `/myus/prod/MYSQL_PASSWORD` に入れる。DB の接続先・メディアのバケットなど Terraform で決まる値は `prod/products/myus/compute` が `/myus/prod/` に入れる |
| SES の SMTP 用の IAM ユーザー | `ses-smtp-myus-prod` を手作業で作り、`myus.media` から送ることだけを許す。認証情報を SSM の `EMAIL_HOST_USER`・`EMAIL_HOST_PASSWORD` に入れる |
| SES の本番利用申請・サービスクォータの引き上げ | AWS に申請する |
| Slack のワークスペースの認可 | AWS のコンソールの Amazon Q Developer in chat applications で、Slack のワークスペースを一度だけ認可する。チャンネルとのつなぎ方は `prod/common/chatbot` で管理する |
| ドメインの購入 | `myus.media` を Route 53 Domains で取った。自動更新・移管ロック・WHOIS の代理公開を有効にしてある（DNS レコードはコードで管理する） |
| DB・S3 のデータ | バックアップで守る（RDS の自動バックアップと AWS Backup、S3 のバージョニング） |

---

## 構成図

Terraform で作るものを、スタックの依存・リクエストの流れ・デプロイの流れ・監視の流れの 4 つに分けて描く。

### スタックの依存と apply の順

矢印は `terraform_remote_state` で outputs を読む向きで、読まれる側 → 読む側。apply は `infra/aws/prod/stacks.txt` の番号の順に流れるので、読まれる側が先に作られる。

```mermaid
flowchart LR
    subgraph common[common]
        network[1. network<br/>VPC・サブネット・SG<br/>NAT インスタンス・S3 エンドポイント]
        parameters[2. parameters<br/>SSM の入れ物]
        ecr[3. ecr<br/>myus-backend]
        acm[4. acm<br/>CloudFront の証明書<br/>myus.media・*.myus.media]
        chatbot[15. chatbot<br/>Slack のチャンネル]
    end
    subgraph general[general]
        cost[5. cost<br/>Budgets・異常検知]
        iam[6. iam-role<br/>GitHub Actions の OIDC ロール]
        audit[7. audit<br/>CloudTrail・GuardDuty<br/>アカウントの安全設定]
    end
    subgraph myus[products/myus]
        media[8. media<br/>S3・CloudFront<br/>media.myus.media]
        frontend[9. frontend<br/>S3・CloudFront<br/>myus.media・www.myus.media]
        database[10. database<br/>RDS MySQL]
        compute[11. compute<br/>EC2・CloudFront・VPC オリジン・IAM<br/>api.myus.media]
        dns[12. dns<br/>Route 53 のレコード<br/>フロント・api・media]
        mail[13. mail<br/>SES・DKIM・MAIL FROM・DMARC]
        monitoring[14. monitoring<br/>CloudWatch Alarms・SNS]
    end

    acm --> media
    acm --> frontend
    acm --> compute
    network --> database
    network --> compute
    parameters --> compute
    database --> compute
    media --> compute
    media --> dns
    frontend --> dns
    compute --> dns
    database --> monitoring
    compute --> monitoring
    cost --> chatbot
    monitoring --> chatbot
```

`ecr`・`cost`・`iam-role`・`audit`・`mail` はほかのスタックの outputs を読まない。`chatbot` は監視と費用の SNS を読むので、`common` にあるが最後に apply する。`iam-role` のデプロイ用のロールは、ECR のリポジトリ・EC2・フロントのバケットを名前の `myus-backend`・`myus-api-prod`・`myus-prod-frontend` で指している。

### リクエストの流れ

```mermaid
flowchart LR
    User[ユーザー]
    Stripe[Stripe]
    Internet[インターネット<br/>Stripe API・SES の SMTP・ECR・SSM など]

    subgraph aws[AWS ap-northeast-1]
        CF_FRONT[CloudFront フロント<br/>CachingOptimized<br/>無いパスは index.html]
        S3_FRONT[(S3<br/>myus-prod-frontend)]
        CF_API[CloudFront API<br/>キャッシュなし<br/>CloudFront-Forwarded-Proto を付ける]
        CF_MEDIA[CloudFront メディア<br/>CachingOptimized]
        S3[(S3<br/>myus-prod-media)]
        S3_HIRES[(S3<br/>myus-prod-hires<br/>配信しない)]
        S3_PICTURE[(S3<br/>myus-prod-picture<br/>配信しない)]
        S3_COMIC[(S3<br/>myus-prod-comic<br/>配信しない)]
        SSM[SSM Parameter Store<br/>/myus/prod/]

        subgraph vpc[VPC 10.0.0.0/16]
            subgraph public[パブリックサブネット]
                NAT[NAT インスタンス<br/>myus-prod-nat・SG nat]
            end
            subgraph app[app サブネット・パブリック IP なし]
                subgraph ec2[EC2 myus-api-prod・SG api]
                    backend[backend<br/>uvicorn :80]
                    worker[worker<br/>決済のイベント]
                    encoder[encoder<br/>HLS・MP3 の変換]
                    redis[(redis)]
                end
            end
            subgraph datastore[datastore サブネット・外への経路なし]
                RDS[(RDS MySQL 9.7<br/>SG database)]
            end
        end
    end

    User -->|HTTPS| CF_FRONT -->|OAC| S3_FRONT
    User -->|HTTPS / WSS| CF_API
    Stripe -->|webhook| CF_API
    CF_API -->|VPC オリジン・HTTP :80<br/>CloudFront のプレフィックスリストだけ許可| backend
    User -->|HTTPS| CF_MEDIA -->|OAC| S3
    backend --> redis
    backend -->|:3306<br/>SG api からだけ許可| RDS
    worker --> RDS
    encoder --> RDS
    backend -->|アップロード| S3
    backend -->|ハイレゾの保存・署名付き URL| S3_HIRES
    User -->|署名付き URL で取得| S3_HIRES
    backend -->|画像の保存・署名付き URL| S3_PICTURE
    User -->|署名付き URL で取得| S3_PICTURE
    backend -->|漫画のページの保存・署名付き URL| S3_COMIC
    User -->|署名付き URL で取得| S3_COMIC
    encoder -->|元のファイルを取り出し・変換結果を置く| S3
    ec2 -.デプロイのときに読む.-> SSM
    ec2 -->|0.0.0.0/0| NAT --> Internet
```

### デプロイの流れ

```mermaid
sequenceDiagram
    autonumber
    actor Dev as 開発者
    participant GH as GitHub Actions
    participant AWS as AWS・Terraform の対象
    participant ECR as ECR<br/>myus-backend
    participant EC2 as EC2<br/>/opt/myus
    participant SSM as SSM Parameter Store
    participant S3F as S3<br/>myus-prod-frontend

    Dev->>GH: PR を出す
    GH->>AWS: infra.yml check・plan・github-actions-terraform-plan
    Dev->>GH: main にマージ
    GH->>AWS: infra.yml apply・github-actions-terraform-apply<br/>stacks.txt の順
    Note over GH: BE が変わったら deploy.yml・github-actions-deploy
    GH->>GH: arm64 のイメージを作る
    GH->>ECR: コミットの SHA のタグで push
    GH->>EC2: SSM Run Command で compose.yml・deploy.sh を送って実行
    EC2->>SSM: /myus/prod/ を読む
    EC2->>EC2: django.env を作る。FIXME が残っていたら止まる
    EC2->>ECR: docker compose pull
    EC2->>EC2: docker compose up -d
    GH->>EC2: 終わるまで get-command-invocation で待つ
    Note over GH: FE が変わったら frontend.yml・github-actions-deploy
    GH->>GH: vite build
    GH->>S3F: assets/ と、それ以外を分けて sync
    GH->>AWS: CloudFront のキャッシュを消す
```

### 監視の流れ

CloudFront のメトリクスは us-east-1 にしか無く、アラームの通知先は同じリージョンの SNS でないといけないので、アラームの SNS のトピックを東京と us-east-1 の 2 つ作っている。GuardDuty の検出は別のセキュリティの SNS に送る。どの SNS も同じメールアドレスに送り、Amazon Q Developer in chat applications で Slack のチャンネルにも流す。

```mermaid
flowchart LR
    subgraph tokyo[ap-northeast-1]
        EC2[EC2<br/>ステータスチェック・CPU クレジット]
        Agent[CloudWatch Agent<br/>メモリ・ディスクの使用率]
        RDS[(RDS<br/>空き容量・CPU)]
        Alarm[CloudWatch Alarms]
        SNS[SNS<br/>myus-prod-alarm]
        GD[GuardDuty<br/>general/audit]
        EB[EventBridge<br/>重要度が中以上]
        SNS_SEC[SNS<br/>myus-prod-security]
    end
    subgraph virginia[us-east-1]
        CF[CloudFront API<br/>5xx の割合]
        Alarm_US[CloudWatch Alarms]
        SNS_US[SNS<br/>myus-prod-alarm]
        Budgets[AWS Budgets・異常検知<br/>general/cost]
        SNS_COST[SNS<br/>myus-prod-cost]
    end
    Chatbot[Amazon Q Developer<br/>in chat applications<br/>common/chatbot]
    Mail[メール]
    subgraph slack[Slack]
        Resource[リソースと死活]
        Cost[料金]
        Security[セキュリティ]
        AppBE[BE のエラー]
        AppFE[FE のエラー]
    end
    Sentry[Sentry<br/>BE・FE]

    EC2 --> Alarm
    Agent --> Alarm
    RDS --> Alarm
    Alarm -->|鳴ったとき・戻ったとき| SNS
    CF --> Alarm_US -->|鳴ったとき・戻ったとき| SNS_US
    GD -->|検出| EB --> SNS_SEC
    Budgets --> SNS_COST
    Budgets --> Mail
    SNS --> Mail
    SNS_US --> Mail
    SNS_SEC --> Mail
    SNS --> Chatbot
    SNS_US --> Chatbot
    SNS_SEC --> Chatbot
    SNS_COST --> Chatbot
    Chatbot --> Resource
    Chatbot --> Cost
    Chatbot --> Security
    Sentry --> AppBE
    Sentry --> AppFE
```

---

## 運用

### 手元から AWS に入る

Identity Center はアカウントへの割り当てを管理できない形で作られたので、手元からは、IAM ユーザー `terraform` の鍵で MFA を使い、管理者のロール `myus-prod-admin` に切りかえて入る。`terraform` ユーザー自身は、このロールに入ることと自分の MFA の登録しかできない。ロールは `prod/general/iam-role` が作る。

- 12 時間に 1 回、次を流して MFA の 6 桁を入れる。そのあと 12 時間は、Terraform・aws コマンド・DB のポート転送が `myus-prod` で動く

  ```bash
  aws sts get-caller-identity --profile myus-admin
  ```

- `~/.aws/config` は次の形にする。鍵は `~/.aws/credentials` の `[myus-terraform]` に置く。作り直すときは、鍵の説明 `Mac terraform myus-prod` を目印にする。Terraform は MFA の入力を受けられないので、`myus-prod` は CLI が残した認証を `credential_process` で渡す

  ```ini
  [profile myus-terraform]
  region = ap-northeast-1

  [profile myus-admin]
  role_arn = arn:aws:iam::<アカウント ID>:role/myus-prod-admin
  source_profile = myus-terraform
  mfa_serial = arn:aws:iam::<アカウント ID>:mfa/<MFA の名前>
  duration_seconds = 43200
  region = ap-northeast-1

  [profile myus-prod]
  credential_process = aws configure export-credentials --profile myus-admin --format process
  region = ap-northeast-1
  ```

- GitHub Actions は OIDC で入るので、この手順は関係しない

### EC2 に入る

EC2 には SSM のセッションで入る。EC2 は作り直すとインスタンス ID が変わるので、`Name` のタグから引く。

```bash
aws ssm start-session --profile myus-prod --target "$(aws ec2 describe-instances --profile myus-prod \
  --filters Name=tag:Name,Values=myus-api-prod Name=instance-state-name,Values=running \
  --query 'Reservations[0].Instances[0].InstanceId' --output text)"
```

### DB のバックアップと戻し方

決済の記録は、法人税法・所得税法の帳簿の保存と電子帳簿保存法のために7年残す。選んだ日の状態に簡単に戻せるようにする。

| 仕組み | 残す期間 | 用途 |
|---|---|---|
| RDS の自動バックアップ | 7日 | 7日の中の好きな時刻に戻す（ポイントインタイムリカバリ） |
| AWS Backup の日ごと（`prod/products/myus/database` の `backup.tf`） | 35日 | 毎日 5:00 JST の状態に戻す |
| AWS Backup の月ごと | 7年 | 毎月1日 5:00 JST の状態に戻す。法律の保存の期間 |
| 手動のスナップショット | 確かめたら消す | 本番に SQL を流す前に取り、失敗したらその直前に戻す |

- 料金は保存した量だけかかる。スナップショットは前との差分だけ増える。AWS Backup のコールドストレージは RDS には使えない
- 決済の記録はこのバックアップとは別に、`payment_event`・`es_event` を消さずに残す。契約・取引・帳簿のテーブルは、`reproject`・`replay_payment_events` でイベントから作り直せる

本番に SQL を流す前のスナップショット：

```bash
aws rds create-db-snapshot --profile myus-prod --db-instance-identifier myus-prod --db-snapshot-identifier myus-prod-before-<PR番号>
aws rds wait db-snapshot-available --profile myus-prod --db-snapshot-identifier myus-prod-before-<PR番号>
```

戻し方：スナップショットや AWS Backup の復旧ポイントから、別の名前の DB を作る。データを確かめてから、アプリの接続先を替えるか、必要な行だけ写す。今の DB は上書きしない。

```bash
aws rds restore-db-instance-from-db-snapshot --profile myus-prod --db-instance-identifier myus-prod-restore --db-snapshot-identifier <スナップショットの名前> --db-subnet-group-name myus-prod
```

確かめたら、手動のスナップショットと戻すために作った DB は消す。

### DB のスキーマの変更

`myus/myus/db/migrations/` は Git の管理外なので、デプロイではマイグレーションを流さない。本番の DB は次の手順で手作業で変える。EC2 に入り、`/opt/myus` で行う。

1. 最初のデプロイ：空の DB に、使い捨てのコンテナでマイグレーションを作って流す。イメージの中は `app` ユーザーでは書けないので root で動かす。作ったファイルはコンテナと一緒に消える

   ```bash
   docker compose run --rm -u root backend sh -c "python manage.py makemigrations myus && python manage.py migrate"
   ```

   本番の DB は、運営者の指示があるまで空にしない。公開する前でも、モデルを変えたら 2 の SQL のやり方で、データを残したままテーブルを変える

2. その後のモデルの変更：PR に書いた `sqlmigrate` の SQL を、デプロイの前に `run_sql` で流す。SQL は標準入力で渡し、1文ずつ流す。テーブルを消す・列を消す変更は、新しいコードが使わなくなってから流す

   ```bash
   docker compose exec -T backend python manage.py run_sql < change.sql
   ```

3. 流したら、その PR に「本番に流した」と日時をコメントで残す。どの SQL を流したかの記録は PR で持つ

### 本番の DB を読む

RDS は外への経路がないサブネットにあり、3306 番に入れるのは API の EC2 だけなので、手元から直接はつなげない。TablePlus などで読むときは、Session Manager のポート転送で EC2 を通す。

- 手元で使うのは、`SELECT` と `SHOW VIEW` だけを許した読むだけのユーザー `myus_readonly`。書き込みは DB の側で止まる
- パスワードは database のスタックが作り、`/myus/prod/readonly/MYSQL_PASSWORD` に置く。デプロイは `/myus/prod/` の直下だけを読むので、アプリのコンテナには入らない
- ポート転送は Mac の launchd で常に動かし、切れたら10秒あとにつなぎ直す。Session Manager は使われないと20分で切れるが、つなぎ直すので TablePlus はいつでも `127.0.0.1:13306` につなげる。スクリプトと設定は `infra/aws/prod/products/myus/database/tunnel/` にある

最初に1回だけ、手元で次を行う。

1. launchd にポート転送を置く

   ```bash
   mkdir -p ~/.local/bin ~/Library/LaunchAgents
   cp infra/aws/prod/products/myus/database/tunnel/db-tunnel.sh ~/.local/bin/myus-db-tunnel
   chmod +x ~/.local/bin/myus-db-tunnel
   sed "s|__HOME__|$HOME|g" infra/aws/prod/products/myus/database/tunnel/media.myus.db-tunnel.plist > ~/Library/LaunchAgents/media.myus.db-tunnel.plist
   launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/media.myus.db-tunnel.plist
   ```

2. database のスタックを apply したあと、ポート転送を通して読むだけのユーザーを作る。親のユーザーのパスワードは `/myus/prod/MYSQL_PASSWORD` から読む。パスワードを SSM の命令の履歴に残さないよう、EC2 の上では流さない

   ```sql
   CREATE USER 'myus_readonly'@'%' IDENTIFIED BY '<readonly のパスワード>';
   GRANT SELECT, SHOW VIEW ON `myus`.* TO 'myus_readonly'@'%';
   ```

3. TablePlus に MySQL の接続を作る。Host は `127.0.0.1`、Port は `13306`、User は `myus_readonly`、Database は `myus`、Over SSH は使わない。パスワードは次で出す

   ```bash
   aws ssm get-parameter --profile myus-prod --name /myus/prod/readonly/MYSQL_PASSWORD --with-decryption --query Parameter.Value --output text
   ```

止めるときは `launchctl bootout "gui/$(id -u)/media.myus.db-tunnel"`、ログは `~/Library/Logs/myus-db-tunnel.log` にある。
