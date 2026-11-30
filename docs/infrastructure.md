# MyUs インフラ構成（AWS）

本番インフラの構成。Terraform は `infra/aws/` にあり、残りの作業は [roadmap.md](roadmap.md) の「インフラ」にある。

今の本番の構成を図にしたものは [aws-architecture.html](aws-architecture.html) にある。claude.ai のアーティファクト（https://claude.ai/artifact/YPksTsPwxBfxxto7enMKoE）として公開しているものと同じ中身で、構成を変えたらこの md と一緒に直し、アーティファクトも同じ URL で出し直す。

## 前提（現状の構成）

| 領域 | 現状 |
|---|---|
| フロントエンド | Vite + React（SPA）。ビルドしたファイルを S3 に置き、CloudFront から `myus.media`・`www.myus.media` で配信する |
| バックエンド | Django 6.1 + django-ninja。ASGI で HTTP と WebSocket（Channels）を処理する。本番は uvicorn で動かす。daphne は受け取ったファイルを丸ごとメモリに載せるので、大きいファイルを上げるとメモリの上限を超える。uvicorn は少しずつ渡し、Django がディスクの一時ファイルに書く。docker-compose では `runserver`（daphne が入っているので ASGI で動く）で `myus_backend:8000` を起動している |
| DB | MySQL 8.4（docker-compose のコンテナ） |
| キャッシュ・Channel Layer | Redis 7（docker-compose のコンテナ） |
| メディア | 開発は `MEDIA_ROOT`（ローカルディスク）、本番（`config/settings/prod.py`）は `django-storages` で S3 に保存し、CloudFront の `MEDIA_DOMAIN` から配信する。接続先は `AWS_STORAGE_BUCKET_NAME`・`AWS_S3_REGION_NAME`・`MEDIA_DOMAIN`（S3 へは EC2 のロールで書くのでキーは要らない）。販売するハイレゾの FLAC は、配信しない別のバケット（`HIRES_BUCKET_NAME`）に置き、5分だけ使える署名付き URL で渡す（`STORAGES["private"]`）。画像の投稿の画像は、変換せずに配信しない別のバケット（`PICTURE_BUCKET_NAME`）に置き、1時間だけ使える署名付き URL で見せる。原寸を買った人にも同じファイルを渡す。一覧のサムネイルだけは縮めて公開のバケットに置く。漫画のページも配信しない別のバケット（`COMIC_BUCKET_NAME`）に置き、1時間だけ使える署名付き URL で渡す。動画は ffmpeg で HLS に変換し、worker は元の動画を一時フォルダに取り出して変換した結果を保存先に上げる（`myus/myus/utils/functions/convert/`） |
| 決済 | Stripe（webhook あり） |
| 非同期処理 | 決済の webhook は記録だけして、`myus_worker`（`process_payment_events`）が DB を定期的に読んで反映する。動画の HLS 変換とオーディオの MP3 への変換・音の大きさの測定は、API がファイルを変換前（`encode_status` が `Encoding`）のまま保存し、`myus_encoder`（`encode_videos`）が DB を定期的に読んで、1回のループで動画とオーディオの両方を処理する。有料チャットの期限が近い人への通知は、`notify_chat_expiring` が1日2回 DB を読んで送る。docker-compose では `myus_notifier` が12時間ごとに回し、本番は EC2 のタイマーが起動して1回で終わる |
| メール | 開発は `console.EmailBackend`（送信されない）。本番（`config/settings/prod.py`）は SMTP で送る。接続先は `EMAIL_HOST`・`EMAIL_PORT`・`EMAIL_HOST_USER`・`EMAIL_HOST_PASSWORD`、送信元は `EMAIL_FROM` |
| CI | GitHub Actions。`backend.yml`：mypy・ruff・`manage.py check`・pytest、`frontend.yml`：`pnpm check`・`pnpm test`・ビルド・main では S3 へのデプロイ、`github-actions.yml`：ワークフロー自体の検査（actionlint・zizmor）、`deploy.yml`：本番へのデプロイ、`infra.yml`：Terraform の plan・apply |

---

## 推奨方針

**「フェーズ 1 で小さく安く本番化し、ユーザーが増えたらフェーズ 2 へ移行する」** 二段階の構成にする。

- フロントも **S3 + CloudFront** で配信する。SPA はビルドしたファイルを置くだけなので、外のサービスを増やさずに AWS と Terraform にまとめる
- メディアは最初から **S3 + CloudFront** に置く（あとから移すとデータ移行が大変なため）
- インフラはすべて **Terraform** で管理し、フェーズ 2 への移行もコードの差し替えで行う
- リージョンは **東京（ap-northeast-1）**

---

## フェーズ 1：小さく本番化（月 $40〜60 目安）

```mermaid
flowchart LR
    User[ユーザー]
    CF_FRONT[CloudFront<br/>myus]
    S3_FRONT[(S3<br/>フロント SPA)]
    CF_API[CloudFront<br/>api.myus]
    CF_MEDIA[CloudFront<br/>media.myus]
    subgraph VPC[VPC（パブリック・app・datastore サブネット）]
        NAT[NAT インスタンス<br/>fck-nat t4g.nano]
        EC2[EC2 t4g.small<br/>docker compose<br/>uvicorn / worker / Redis]
        RDS[(RDS MySQL<br/>db.t4g.micro)]
    end
    S3[(S3<br/>メディア)]
    SES[SES]
    Stripe[Stripe]
    SSM[SSM Parameter Store]

    User --> CF_FRONT -->|OAC| S3_FRONT
    User -->|HTTPS / WSS| CF_API -->|VPC オリジン| EC2
    User --> CF_MEDIA -->|OAC| S3
    EC2 --> RDS
    EC2 -->|Gateway エンドポイント| S3
    EC2 --> NAT
    NAT --> SES
    NAT --> Stripe
    EC2 -.起動時に取得.-> SSM
    Stripe -->|webhook| CF_API
```

### 構成要素

| 用途 | サービス | 内容 |
|---|---|---|
| API・WebSocket | **EC2 t4g.small**（ARM, 2vCPU / 2GB） | 今の docker-compose をほぼそのまま使う。`backend`（uvicorn。HTTP+WS）、`worker`（決済のイベントの反映）、`encoder`（動画の HLS 変換・オーディオの MP3 変換）、`redis` の 4 コンテナ。有料チャットの期限の通知 `notifier` は常には動かさず、タイマーが1日2回起動する |
| API の入口 | **CloudFront** + **ACM** | TLS 終端。WebSocket にも対応している。ALB（月 $20 以上）を使わずに HTTPS 化できる。オリジンは CloudFront の **VPC オリジン**で、プライベートサブネットの EC2 に直接つなぐ。VPC オリジンは無料。WebSocket も VPC オリジンを通る（2026 年 5 月から）。EC2 の SG の 80 番は、CloudFront のマネージドプレフィックスリストからだけ許可する。オリジンの応答を待つのは120秒。申請せずに上げられる上限が120秒なので、それに合わせた。この待ち時間にアップロードを送る時間は入らず、送り終えてから返事が来るまでだけを数える。2026-11-23 に、30MB を104秒かけて送っても返事が届くことを確かめた。動画は受け取ったあとに一時ファイルへの書き写しと S3 への保存をするので、上限の 5GB では約80秒かかる。1GB あたり、ディスクに書くのに7.3秒、S3 に上げるのに8.5秒だった。CloudFront → EC2 は HTTP（80 番）になる（EC2 に証明書を置かないため）。暗号化が要るようになったら ALB か EC2 側の TLS を足す |
| ネットワーク | **VPC**・**NAT インスタンス**・**S3 の Gateway エンドポイント** | EC2 は外から入る経路のない `app` サブネットに置き、パブリック IP を持たない。外への通信（Stripe API・SES の SMTP・ECR・SSM・CloudWatch・Docker Hub・dnf・GitHub）は、パブリックサブネットの NAT インスタンス（fck-nat の AMI・t4g.nano）を通る。NAT Gateway は月 $45 以上かかるので使わない。S3 への通信と ECR のイメージの層は、無料の Gateway エンドポイントで NAT を通らずに S3 に行く。NAT インスタンスは 1 台なので、止まると EC2 から外に出られなくなる（API は CloudFront から届くので受け付けは続く）。RDS は外への経路のない `datastore` サブネットに置く |
| DB | **RDS for MySQL db.t4g.micro**（シングル AZ, gp3 20GB） | 自動バックアップ（7 日）とパッチ適用を任せる。パスワードは Terraform の ephemeral な `random_password` で作り、RDS（`password_wo`）と SSM の `/myus/prod/MYSQL_PASSWORD`（`value_wo`）に同じ値を入れる。state には残らない |
| キャッシュ・Channel Layer | EC2 上の **Redis コンテナ** | フェーズ 1 では ElastiCache を使わずにコストを抑える |
| フロント配信 | **S3** + **CloudFront**（OAC） | `prod/products/myus/frontend`。`myus.media`・`www.myus.media` で配信する。SPA なので、`/` と S3 に無いパスには `index.html` を返す。`frontend.yml` が main でビルドし、`assets/` は長くキャッシュし、それ以外は毎回確かめるようにして S3 に送り、キャッシュを消す |
| メディア保存 | **S3** | `django-storages[s3]` の `S3Storage`（`config/settings/prod.py` の `STORAGES`）。バケットは非公開にし、EC2 のロールで書く。動画は、API がマルチパートのアップロードを始めて署名付き URL を渡し、ブラウザから S3 に分けて直接上げる。API の CloudFront の待ち時間と、1回で送れる 5GB の上限を超えるため。公開のメディアのバケットには `myus.media`・`www.myus.media` からの PUT を許す CORS を付け、`ETag` を見せる。途中でやめた分割は7日で消える。EC2 のロールには、取り消すための `s3:AbortMultipartUpload` も許す |
| メディア配信 | **CloudFront**（OAC） | HLS（`.m3u8` / `.ts`）・画像を配信する。有料コンテンツは **署名付き Cookie** で保護する。動画のプレーヤーは HLS をスクリプトで読むので、`myus.media`・`www.myus.media` からの読み込みに `Access-Control-Allow-Origin` を返す。要求のヘッダーはすべて許す。管理ポリシーの `Managed-SimpleCORS` は、Chrome が付ける `priority` などのヘッダーがあると返さず、動画が再生できなかった |
| メール | **SES** | 今の SMTP の設定のまま、接続先を SES の SMTP（`email-smtp.ap-northeast-1.amazonaws.com`）にする（`django-ses` は入れなくてよい）。本番利用申請（サンドボックス解除）が必要。SPF・DKIM・DMARC は Route 53 で設定する。SES は送るだけなので、`myus.media` に届くメールは転送サービスの ImprovMX で運営用の Gmail に転送する（MX は `mail` のスタックが作る） |
| シークレット | **SSM Parameter Store**（SecureString） | Stripe キー・JWT シークレットなど。EC2 の IAM ロールで読み取り、起動時に環境変数へ展開する |
| DNS | **Route 53** | `myus.media`・`www.myus.media`（フロント）・`api.myus.media`・`media.myus.media` |
| 監視 | **CloudWatch**（Agent・Alarms）+ **AWS Budgets** | `prod/products/myus/monitoring` が、EC2 のステータスチェック・CPU クレジット・メモリとディスクの使用率（CloudWatch Agent が送る）、RDS の空き容量・CPU、API の CloudFront の 5xx の割合にアラームを付け、SNS からメールで通知する。CloudFront のメトリクスは us-east-1 にあるので、5xx のアラームと SNS のトピックは us-east-1 にも作る。予算超過は `prod/general/cost` がメールで通知する |
| デプロイ | **GitHub Actions** → **ECR** → EC2（SSM Run Command で `docker compose pull && up -d`） | 認証は OIDC で行う（アクセスキーを使わない）。`.github/workflows/deploy.yml` が arm64 のイメージを buildx で作って ECR に push し、ライブラリの層は GitHub Actions のキャッシュで使い回す。`compute/deploy/` の `compose.yml`・`deploy.sh` を EC2 に送って実行する。`deploy.sh` は SSM の `/myus/prod/` から `django.env` を作ってから起動する。あわせて systemd のタイマー `myus-notify-chat-expiring.timer` を入れ、毎日 9 時と 21 時に `docker compose run --rm notifier` を動かす |

### HLS 変換・MP3 変換の分離

- アップロードされたら、API はファイルを S3 に置いて **動画・オーディオを変換前のまま保存するだけ**にする
- `encoder` コンテナ（`encode_videos`）が変換前の動画を S3 から一時フォルダに取り出して ffmpeg で変換し、結果を S3 に置く
- オーディオも同じ `encoder` コンテナが処理する。S3 から一時フォルダに取り出し、ビットレートを確かめ、MP3 以外は MP3 に変換して S3 に置き、音の大きさを測る。変換したときは、`Done` に保存したあとで元のファイルを S3 から消す
- 同じ EC2 内でも、コンテナ（プロセス）を分けて CPU 制限（`cpus:`）をかければ API への影響を抑えられる
- メモリが 2GB しかないので、コンテナごとにメモリの上限（`mem_limit`）を付け、EC2 に 2GB のスワップを置いている。1 つのコンテナが使いすぎても、そのコンテナだけが落ちて `restart: always` で上がり直し、OS ごと固まらない
- メモリに余裕がないので、1日に数回だけ動けばよい処理は常に動くコンテナにしない。compose の `profiles: [job]` のサービスにして `up` では起動せず、systemd のタイマーから `docker compose run --rm` で起動して終わらせる。有料チャットの期限の通知 `notifier` がこの形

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

- EC2 1 台の CPU・メモリが常に逼迫している（特に HLS 変換）
- ダウンタイムを許容できなくなった（有料プランのユーザーが増えたなど）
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
| 非同期処理 | worker が DB を定期的に読む（決済のイベントは `myus_worker`、動画とオーディオの変換は `myus_encoder`、期限の通知は `myus_notifier`） | **SQS**（DLQ 付き）→ `worker` |
| 動画変換 | ffmpeg（`encoder` コンテナ） | **MediaConvert**（S3 へのアップロードをトリガーに実行、ABR 対応） |
| 予約公開（`published_at`） | 定期処理は持たない。一覧・詳細・通知を取るときに `published_at` が今より前のものだけに絞る | **EventBridge Scheduler**（公開の瞬間に通知を送るなど、その時点で処理が要るようになったら） |
| 不適切コンテンツ対策 | なし | **Rekognition** のモデレーション（任意） |

### NAT Gateway を避ける工夫

NAT Gateway は 1 個で月 $45 以上かかるため、フェーズ 1 では NAT インスタンス（fck-nat）で外に出ている。フェーズ 2 でも、次の組み合わせで NAT Gateway を後回しにできる。

- Fargate タスクも `app` サブネットに置き、今の NAT インスタンスと S3 の Gateway エンドポイントを使い続ける
- 通信が増えて NAT インスタンスが細くなったら、ECR・SSM・SQS・CloudWatch Logs の VPC エンドポイント（1 個で月 $8 ほど）を足すか、NAT Gateway に替える

---

## IaC（Terraform）

### ディレクトリ構成

rcmr-studio の `infra/aws` と同じ形にする。ディレクトリ 1 つが 1 つの state（スタック）になる。

```
infra/
├── .gitignore
└── aws/
    ├── modules/              # 使い回すモジュール（cost・github-actions・cloudfront-oac など）
    └── prod/
        ├── variables.tf      # params（環境の共通パラメータ）
        ├── outputs.tf
        ├── general/          # アカウント全体にかかるもの（cost・iam-role）
        ├── common/           # 環境の共通基盤（network・parameters・ecr・acm）
        └── products/
            └── myus/         # MyUs のリソース（media・database・compute・dns・mail・monitoring）
```

- 環境は `prod` の 1 つで始める。`stg` は必要になってから `prod` と同じ形で足す
- 各スタックは `module "params" { source = "../../" }`（深さに合わせる）で params を読み、`local.p = module.params.params` として使う
- ほかのスタックの値は `terraform_remote_state` で outputs から読む

### 運用ルール

- state は S3（`terraform-myus-prod`）に保存し、`key` はスタックのパス（例：`general/cost/terraform.tfstate`）にする。ロックには `use_lockfile = true` を使う（DynamoDB は不要）
- provider のバージョンは固定する（`version = "6.x.y"`）
- provider の `default_tags` に `Env`・`Product`・`ManagedBy = "terraform"` を付ける
- AWS CLI のプロファイルは `myus-prod`（params の `profile`）
- 公開リポジトリなので、メールアドレスなど公開したくない値は params に書かず、スタックの `variable` にして `terraform.tfvars`（Git 管理外）か `TF_VAR_<名前>` で渡す
- `.github/workflows/infra.yml` で、PR では全スタックの `fmt`・`validate`・`plan`、main にマージされたら全スタックの `apply` を流す。`infra/` を変えていなくても、Actions の画面から main で手動実行すれば `apply` を流せる（最初の構築など）。plan の結果はジョブのログで見る。スタックは `infra/aws/prod/stacks.txt` の順に plan・apply する（ほかのスタックの outputs を読むスタックは、読まれる側より後に書く）。スタックを足したら `stacks.txt` にも足す（足し忘れは `check` で止まる）
- 公開リポジトリは Actions のログも公開されるので、公開したくない `variable` には `sensitive = true` を付けて plan に出さない
- コンソールでの手作業による変更は禁止する。`infra.yml` が毎週月曜 9:00（JST）に main で全スタックの `plan` を流し、コードと AWS に差分があればジョブを失敗させる（GitHub の失敗の通知で気づく）。plan のロール（`github-actions-terraform-plan`）は、そのために main からも使えるようにしている

### コード化しないもの（手作業）

| 項目 | 対応 |
|---|---|
| AWS アカウントの作成・ルートユーザーの MFA・請求設定 | 最初に一度だけ手作業で行う |
| state 用の S3 バケット（`terraform-myus-prod`） | 手作業で作り、バージョニングを有効にする |
| 環境変数の値 | 入れ物（`prod/common/parameters` の `/myus/prod/<名前>`）だけを Terraform で `FIXME` の値で作り、本当の値は `aws ssm put-parameter --overwrite` で入れる。Git にも state にも残らない（`value_wo`）。DB のパスワードは `prod/products/myus/database` が作って `/myus/prod/MYSQL_PASSWORD` に入れる。DB の接続先・メディアのバケットなど Terraform で決まる値は `prod/products/myus/compute` が `/myus/prod/` に入れる |
| SES の本番利用申請・サービスクォータの引き上げ | AWS に申請する |
| ドメインの購入 | 手作業で行う（DNS レコードはコードで管理する） |
| DB・S3 のデータ | バックアップで守る（RDS の自動バックアップ、S3 のバージョニング） |

---

## 構成図

Terraform で作るものを、スタックの依存・リクエストの流れ・デプロイの流れ・監視の流れの 4 つに分けて描く。ドメイン関連（ACM・Route 53・SES）はまだ無いので描いていない。

### スタックの依存と apply の順

矢印は `terraform_remote_state` で outputs を読む向き（読まれる側 → 読む側）。apply は `infra/aws/prod/stacks.txt` の番号の順に流れるので、読まれる側が先に作られる。

```mermaid
flowchart LR
    subgraph common[common]
        network[1. network<br/>VPC・サブネット・SG<br/>NAT インスタンス・S3 エンドポイント]
        parameters[2. parameters<br/>SSM の入れ物]
        ecr[3. ecr<br/>myus-backend]
        acm[4. acm<br/>CloudFront の証明書<br/>myus.media・*.myus.media]
    end
    subgraph general[general]
        cost[5. cost<br/>Budgets・異常検知]
        iam[6. iam-role<br/>GitHub Actions の OIDC ロール]
    end
    subgraph myus[products/myus]
        media[7. media<br/>S3・CloudFront<br/>media.myus.media]
        frontend[8. frontend<br/>S3・CloudFront<br/>myus.media・www.myus.media]
        database[9. database<br/>RDS MySQL]
        compute[10. compute<br/>EC2・CloudFront・VPC オリジン・IAM<br/>api.myus.media]
        dns[11. dns<br/>Route 53 のレコード<br/>フロント・api・media]
        mail[12. mail<br/>SES・DKIM・MAIL FROM・DMARC]
        monitoring[13. monitoring<br/>CloudWatch Alarms・SNS]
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
```

`ecr`・`cost`・`iam-role` はほかのスタックの outputs を読まない。`iam-role` のデプロイ用のロールは、ECR のリポジトリ・EC2・フロントのバケットを名前（`myus-backend`・`myus-api-prod`・`myus-prod-frontend`）で指している。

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
                RDS[(RDS MySQL 8.4<br/>SG database)]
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
    participant AWS as AWS（Terraform の対象）
    participant ECR as ECR<br/>myus-backend
    participant EC2 as EC2<br/>/opt/myus
    participant SSM as SSM Parameter Store
    participant S3F as S3<br/>myus-prod-frontend

    Dev->>GH: PR を出す
    GH->>AWS: infra.yml check・plan（github-actions-terraform-plan）
    Dev->>GH: main にマージ
    GH->>AWS: infra.yml apply（github-actions-terraform-apply）<br/>stacks.txt の順
    Note over GH: BE が変わったら deploy.yml（github-actions-deploy）
    GH->>GH: arm64 のイメージを作る
    GH->>ECR: コミットの SHA のタグで push
    GH->>EC2: SSM Run Command で compose.yml・deploy.sh を送って実行
    EC2->>SSM: /myus/prod/ を読む
    EC2->>EC2: django.env を作る（FIXME が残っていたら止まる）
    EC2->>ECR: docker compose pull
    EC2->>EC2: docker compose up -d
    GH->>EC2: 終わるまで get-command-invocation で待つ
    Note over GH: FE が変わったら frontend.yml（github-actions-deploy）
    GH->>GH: vite build
    GH->>S3F: assets/ と、それ以外を分けて sync
    GH->>AWS: CloudFront のキャッシュを消す
```

### DB のスキーマの変更

`myus/myus/db/migrations/` は Git の管理外なので、デプロイではマイグレーションを流さない。本番の DB は次の手順で手作業で変える。EC2 には SSM のセッションで入り、`/opt/myus` で行う。EC2 は作り直すとインスタンス ID が変わるので、`Name` のタグから引く。

```bash
aws ssm start-session --profile myus-prod --target "$(aws ec2 describe-instances --profile myus-prod \
  --filters Name=tag:Name,Values=myus-api-prod Name=instance-state-name,Values=running \
  --query 'Reservations[0].Instances[0].InstanceId' --output text)"
```

1. 最初のデプロイ：空の DB に、使い捨てのコンテナでマイグレーションを作って流す。イメージの中は `app` ユーザーでは書けないので root で動かす。作ったファイルはコンテナと一緒に消える

   ```bash
   docker compose run --rm -u root backend sh -c "python manage.py makemigrations myus && python manage.py migrate"
   ```

   本番の DB は、運営者の指示があるまで空にしない。公開する前でも、モデルを変えたら 2 の SQL のやり方で、データを残したまま表を変える

2. その後のモデルの変更：PR に書いた `sqlmigrate` の SQL を、デプロイの前に `run_sql` で流す。SQL は標準入力で渡し、1文ずつ流す。表を消す・列を消す変更は、新しいコードが使わなくなってから流す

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

### 監視の流れ

CloudFront のメトリクスは us-east-1 にしか無く、アラームの通知先は同じリージョンの SNS でないといけないので、SNS のトピックを東京と us-east-1 の 2 つ作っている。どちらも同じメールアドレスに送る。

```mermaid
flowchart LR
    subgraph tokyo[ap-northeast-1]
        EC2[EC2<br/>ステータスチェック・CPU クレジット]
        Agent[CloudWatch Agent<br/>メモリ・ディスクの使用率]
        RDS[(RDS<br/>空き容量・CPU)]
        Alarm[CloudWatch Alarms]
        SNS[SNS<br/>myus-prod-alarm]
    end
    subgraph virginia[us-east-1]
        CF[CloudFront API<br/>5xx の割合]
        Alarm_US[CloudWatch Alarms]
        SNS_US[SNS<br/>myus-prod-alarm]
    end
    Budgets[AWS Budgets・異常検知<br/>general/cost]
    Mail[メール]

    EC2 --> Alarm
    Agent --> Alarm
    RDS --> Alarm
    Alarm -->|鳴ったとき・戻ったとき| SNS --> Mail
    CF --> Alarm_US -->|鳴ったとき・戻ったとき| SNS_US --> Mail
    Budgets --> Mail
```

---

## 移行ステップ

進め方と残りの作業は [roadmap.md](roadmap.md) の「インフラ」にある。
