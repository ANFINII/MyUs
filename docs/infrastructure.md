# MyUs インフラ構成（AWS）

何をどの値で作っているかの一覧は [aws.md](aws.md) にある。

- Terraform は `infra/aws/` にある
- 残りの作業は [roadmap.md](roadmap.md) の「インフラ」にある
- 図にしたものは [aws-architecture.html](aws-architecture.html) にある。同じ中身を claude.ai のアーティファクト https://claude.ai/artifact/YPksTsPwxBfxxto7enMKoE として公開している
- 構成を変えたらこの md と aws-architecture.html を一緒に直し、アーティファクトも同じ URL で出し直す

## アプリの構成

技術スタックと開発の構成は [architecture.md](architecture.md) にある。

| 領域 | 現状 |
|---|---|
| バックエンド | 本番は uvicorn で動かす。daphne は受け取ったファイルを丸ごとメモリに載せ、大きいファイルでメモリの上限を超えるため。uvicorn は少しずつ渡し、Django がディスクの一時ファイルに書く |
| メディア | 本番は `config/settings/prod.py` で `django-storages` を使って S3 に保存し、CloudFront の `MEDIA_DOMAIN` から配信する。接続先は `AWS_STORAGE_BUCKET_NAME`・`AWS_S3_REGION_NAME`・`MEDIA_DOMAIN`。S3 へは ECS のタスクロールで書くのでキーは要らない |
| 配信しないメディア | 販売するハイレゾの FLAC は `HIRES_BUCKET_NAME` のバケットに置き、署名付き URL で渡す。使える時間は、ダウンロードが5分、再生が1時間。`STORAGES["private"]` を使う。画像の投稿の画像は変換せずに `PICTURE_BUCKET_NAME` のバケットに置き、1時間だけ使える署名付き URL で見せる。ダウンロードの zip は、元のファイルと同じバケットの `download/` に作り、ライフサイクルで1日たつと消す。原寸を買った人にも同じファイルを渡し、投稿者が選んだサムネイルだけは縮めて公開のバケットに置く。漫画のページは `COMIC_BUCKET_NAME` のバケットに置き、1時間だけ使える署名付き URL で渡す |
| メール | 本番（`config/settings/prod.py`）は SMTP で送る。接続先は `EMAIL_HOST`・`EMAIL_PORT`・`EMAIL_HOST_USER`・`EMAIL_HOST_PASSWORD`、送信元は `EMAIL_FROM`。開発は `console.EmailBackend` で送らない |

CI のワークフローは [architecture.md](architecture.md) の「静的解析・CI」、デプロイと Terraform のワークフローはこのページの「デプロイ」と「運用ルール」にある。

---

## 方針

フェーズ 1 で小さく安く本番化し、ユーザーが増えたらフェーズ 2 へ移行する。

- リージョンは **東京の ap-northeast-1**
- インフラはすべて **Terraform** で管理し、フェーズ 2 への移行もコードの差し替えで行う
- フロントも **S3 + CloudFront** で配信し、外のサービスを増やさずに AWS と Terraform にまとめる
- メディアは、あとからのデータの移行を避けるため最初から **S3 + CloudFront** に置く

---

## フェーズ 1：小さく本番化（月 $100 目安）

今の本番の構成。図は下の「構成図」にある。費用の目安は下の「コスト目安」。

### 構成要素

| 用途 | サービス | 内容 |
|---|---|---|
| DNS | **Route 53** | `myus.media`・`www.myus.media` はフロント、`api.myus.media` は API、`media.myus.media` はメディア |
| フロント配信 | **S3** + **CloudFront** の OAC | `prod/products/myus/frontend` |
| API の入口 | **CloudFront** + **ACM** | TLS を終える |
| オリジンの待ち時間 | **CloudFront** | オリジンの応答を待つのは120秒で、申請せずに上げられる上限に合わせた |
| ネットワーク | **VPC**・**NAT インスタンス**・**S3 の Gateway エンドポイント** | ALB と ECS のタスクは外から入る経路のない `app` サブネットに置き、パブリック IP を持たない |
| API・WebSocket | **ECS Fargate**（ARM）+ 内部の **ALB** | クラスター `myus-prod`。`prod/products/myus/compute` の `ecs.tf`・`service.tf`・`alb.tf` |
| キャッシュ・Channel Layer | ECS の **Redis のタスク** | フェーズ 1 では ElastiCache を使わずにコストを抑える。ほかのタスクは Service Connect の `redis` でつなぐ |
| DB | **RDS for MySQL db.t4g.micro**。シングル AZ・gp3 20GB | 容量は 50GB まで自動で増える |
| メディア保存 | **S3** | `django-storages[s3]` の `S3Storage`（`config/settings/prod.py` の `STORAGES`） |
| メディア配信 | **CloudFront**（OAC） | HLS（`.m3u8`・`.ts`）と画像を配信する |
| ライブ配信 | **Amazon IVS**（Basic） | `prod/products/myus/compute` の `live.tf`。公開するまでオフ |
| メール | **SES** | SMTP の設定のまま、接続先を SES の SMTP（`email-smtp.ap-northeast-1.amazonaws.com`）にしている |
| シークレット | **SSM Parameter Store**（SecureString） | Stripe キー・JWT シークレットなど |
| デプロイ | **GitHub Actions** → **ECR** → ECS のサービスの更新 | 認証は OIDC で行う（アクセスキーを使わない） |
| 監視 | **CloudWatch**（Alarms）+ **AWS Budgets** | `prod/products/myus/monitoring` が、ALB のヘルスチェックを通る backend の数・ECS のサービスごとのメモリの使用率、RDS の空き容量・CPU、API の CloudFront の 5xx の割合、アプリのエラーのログ・worker の生存ログの途絶・決済のイベントの滞留にアラームを付け、SNS からメールで通知する |
| Slack への通知 | **Amazon Q Developer in chat applications**（旧 AWS Chatbot） | `prod/common/chatbot` が、監視と費用の SNS を Slack のチャンネルにつなぐ |
| 監査と検知 | **CloudTrail**・**GuardDuty**・**IAM Access Analyzer** | `prod/general/audit` が作る |

#### フロント配信

- `www.myus.media` は CloudFront Functions の `frontend/ogp.js` が、パスとクエリを保ったまま `myus.media` に 301 で移す
- SPA なので、画面のルートは `frontend/ogp.js` が `index.html` に向けて 200 で返す。ルートにも S3 にも無いパスには `index.html` を 404 で返す
- トップ・一覧・ガイドの入口と各ページなどの静的ページは、ビルドのときに `<title>`・canonical・`og:url` を入れた `pages/` 以下の HTML を作り、同じ Function がだれに対してもそれを返す。`index.html` には canonical と `og:url` を入れない
- 作品の詳細 `/media/{種類}/{ulid}`・ユーザーページ `/userpage/{ulid}`・シリーズ `/userpage/series/{ulid}`・プレイリスト `/userpage/playlist/{ulid}`・Quip `/quip/{ulid}` へ X・LINE・Google などのクローラーが来たら、CloudFront Functions（`frontend/ogp.js`）が `api.myus.media` の `/api/ogp/` 以下に向け直し、OGP の meta タグ・JSON-LD と、ブログの無料の本文だけの HTML を返す。ふつうのブラウザは今までどおり `index.html`
- オーディオと漫画の OGP の画像は、サムネイルを 1200×630 の背景に縮めて置いた画像にする。`/ogp/{種類}/{ulid}.jpg` を同じ Function が `/api/ogp/image/{種類}/{ulid}` に向け直す。CloudFront に 1 日残る
- `/sitemap.xml` は同じ Function が `/api/sitemap` に向け直し、公開中の作品・シリーズ・Quip・ユーザーページの URL を動的に返す。CloudFront に 1 日残る
- セキュリティのヘッダーは `frontend/csp.tf` のポリシーで付ける。CSP は `Content-Security-Policy-Report-Only` で、止めずに Sentry へ報告だけを送る

#### API の入口

- オリジンは CloudFront の **VPC オリジン**で、プライベートサブネットの内部の ALB `myus-api-prod` につなぐ。WebSocket も通る
- ALB の SG の 80 番は、CloudFront のマネージドプレフィックスリストからだけ許可する。タスクの SG の 8000 番は ALB からだけ許可する
- ALB に証明書を置かないので、CloudFront → ALB は 80 番の HTTP になる
- ALB の待ち時間は、CloudFront と同じ120秒。`backend` の keep-alive はそれより長い130秒にする
- ヘルスチェックは `/` で、200〜499 を正常にする。Django の `ALLOWED_HOSTS` がタスクの IP を 400 で返すため

#### オリジンの待ち時間

- この待ち時間にアップロードを送る時間は入らず、送り終えてから返事が来るまでだけを数える
- 動画は受け取ったあとに一時ファイルへの書き写しと S3 への保存をするので、上限の 5GB では約80秒かかる

#### ネットワーク

- 外への通信は、パブリックサブネットの NAT インスタンスを通る。相手は Stripe API・Amazon IVS・SES の SMTP・ECR・SSM・CloudWatch・Docker Hub・dnf・GitHub。NAT インスタンスは fck-nat の AMI の t4g.nano
- NAT Gateway は月 $45 以上かかるので使わない
- S3 への通信と ECR のイメージの層は、無料の Gateway エンドポイントで NAT を通らずに S3 に行く
- NAT インスタンスは 1 台なので、止まるとタスクから外に出られなくなる。API は CloudFront から届くので受け付けは続く
- RDS は外への経路のない `datastore` サブネットに置く

#### API・WebSocket

- `backend`・`worker`・`redis` の 3 つのサービスが常に動く。それぞれのすることは [architecture.md](architecture.md) の「worker による非同期の処理」
- `encoder` は常には動かさず、動画かオーディオを作ったときと、編集でファイルを差し替えたときに `backend` が `RunTask` でタスクを起動する。動いているタスクがあれば起動しない
- `notifier` は常には動かさず、EventBridge Scheduler の `myus-notifier-prod` が毎日 9 時と 21 時にタスクを起動する
- `live` はライブの配信を調べるサービスで、公開するまでは 0 台にする
- タスクの大きさ：`backend` は 0.5 vCPU・1GB、`worker`・`live`・`redis`・`notifier` は 0.25 vCPU・0.5GB、`encoder` は 4 vCPU・8GB と作業用のディスク 100GB
- ログは CloudWatch Logs の `/ecs/myus-prod` に30日残す
- `backend` だけ ECS Exec を有効にし、タスクに入るときと DB へのポート転送の踏み台に使う

#### DB

- 自動バックアップの 7 日とパッチ適用を任せる
- 長く残すバックアップは AWS Backup で取る。下の「DB のバックアップと戻し方」を見る
- パスワードは Terraform の ephemeral な `random_password` で作り、RDS の `password_wo` と SSM の `/myus/prod/MYSQL_PASSWORD` の `value_wo` に同じ値を入れる。state には残らない

#### メディア保存

- バケットは非公開にし、ECS のタスクロールで書く
- 動画は、API がマルチパートのアップロードを始めて署名付き URL を渡し、ブラウザから S3 に分けて直接上げる。API の CloudFront の待ち時間と、1回で送れる 5GB の上限を超えるため
- 公開のメディアのバケットには `myus.media`・`www.myus.media` からの PUT を許す CORS を付ける
- 途中でやめた分割は7日で消える
- タスクロールには、取り消すための `s3:AbortMultipartUpload` も許す

#### メディア配信

- 有料のものは配信しないバケットに置き、署名付き URL で渡す
- 公開のメディアには `Cache-Control: public, max-age=31536000, immutable` を付け、ブラウザに1年覚えさせる。CloudFront Functions（`media/cache.js`）で付け、エラーの応答には付けない。アプリが保存するファイルは、名前を保存のたびに変え、同じ URL の中身は書き換えない。標準のバナーとアイコンの `static/img/` は名前が固定で、Terraform が置く
- 動画のプレーヤーは HLS をスクリプトで読むので、`myus.media`・`www.myus.media` からの読み込みに `Access-Control-Allow-Origin` を返す
- 要求のヘッダーはすべて許す
- 管理ポリシーの `Managed-SimpleCORS` は、Chrome が付ける `priority` などのヘッダーがあると返さないので使わない

#### 動画とオーディオのトークン

- URL の先頭の `/{期限}.{署名}/` を、CloudFront Functions（`media/token.js`）が確かめて外してから S3 を読む。期限切れと署名の違うものは 403。トークンの無い URL は、`images/`・`videos/advertise/`・`static/` だけを通し、ほかは 403
- API は `videos/video/`・`audios/` の URL を返すときに、`create_url` でトークンを付ける。期限は24〜48時間で、UTC の日の区切りにそろえる。`MEDIA_TOKEN_SECRET` が空か `FIXME` のときは付けない
- 署名は `{期限}/{ディレクトリ}/{ファイル名の _ と . より前}` の HMAC-SHA256 を、パディングの無い base64url にしたもの。同じ作品の分割ファイルと場面の画像は、同じトークンで読める
- 鍵は SSM の `/myus/prod/MEDIA_TOKEN_SECRET` と、CloudFront の KeyValueStore `myus-media-prod` の `media_token_secret` に同じ値を入れる

```sh
SECRET=$(openssl rand -hex 32)
aws ssm put-parameter --profile myus-prod --type SecureString --overwrite --name /myus/prod/MEDIA_TOKEN_SECRET --value "$SECRET"
ARN=$(aws cloudfront list-key-value-stores --profile myus-prod --query "KeyValueStoreList.Items[?Name=='myus-media-prod'].ARN" --output text)
ETAG=$(aws cloudfront-keyvaluestore describe-key-value-store --profile myus-prod --kvs-arn "$ARN" --query ETag --output text)
aws cloudfront-keyvaluestore put-key --profile myus-prod --kvs-arn "$ARN" --if-match "$ETAG" --key media_token_secret --value "$SECRET"
```

#### ライブ配信

- Amazon IVS の Basic。チャンネルはライブを作るたびに `backend` が作り、録画を保存したら消す。配信していない間の料金はかからない
- 録画は非公開の `live-recording` のバケットに置き、アーカイブに写したかに関係なく、置いてから7日で消える
- 再生は、IVS に登録した公開鍵と対の秘密鍵で署名した URL を使う。秘密鍵は SSM の `/myus/prod/IVS_PLAYBACK_PRIVATE_KEY` に、改行を `\n` にした1行で入れる
- 公開と停止の手順は [roadmap.md](roadmap.md) の「ライブ配信」

#### メール

- `django-ses` は使わない
- 本番利用は 2026-12-22 に通った。1日 50,000 通・毎秒 14 通まで送れる
- バウンスと苦情は、Configuration Set `myus-prod` が SNS のトピック `myus-prod-mail-event` に送り、運営のメールに届く。Configuration Set は `myus.media` の identity の既定にしてあり、送る側のコードは変えない
- SPF・DKIM・DMARC・MAIL FROM は `mail` のスタックが Route 53 に作る
- Search Console の所有権の確認は、ドメインのプロパティの TXT レコードで行う。同じ名前の TXT は1つのレコードにまとめるので、SPF の `receive_spf` の値に足している
- SES は送るだけなので、`myus.media` に届くメールは転送サービスの ImprovMX で運営用の Gmail に転送する。MX も `mail` のスタックが作る
- 転送するのは `support@` だけで、転送されたメールは Gmail で迷惑メールに入りやすい

#### シークレット

- タスク定義の `secrets` に `/myus/prod/` のパラメータを並べ、タスクの起動のときに ECS の実行ロールが読んで環境変数にする
- 値を変えたら、サービスを新しくデプロイし直すまでタスクに反映されない

#### デプロイ

- `.github/workflows/deploy.yml` が arm64 のイメージを buildx で作って ECR に push し、ライブラリの層は GitHub Actions のキャッシュで使い回す
- `backend`・`worker`・`encoder`・`notifier`・`live` のタスク定義を新しいイメージで登録し直し、`backend`・`worker`・`live` のサービスを更新する。`encoder` は起動のたびに、`notifier` は定期実行のたびに最新のタスク定義を使う
- サービスを更新する前に、新しいイメージの使い捨てのタスクで `check_schema` を流し、本番の DB がモデルと合わなければ止める
- 新しいタスクが ALB のヘルスチェックを通ってから古いタスクを止めるので、デプロイで API は止まらない。新しいタスクが起動できなければ前のタスク定義に戻る
- 更新のあとに、新しい版が動いていることと、`/api/health` と動画の一覧の応答を確かめる。だめなら `backend`・`worker` を前の版に戻し、`deploy` を失敗にする。`encoder`・`notifier`・`live` は、確かめたあとに登録する
- タスク定義とサービスは Terraform が作るが、サービスのタスク定義は `ignore_changes` にしてデプロイに任せる。タスク定義は `track_latest` で最新の版と比べるので、デプロイが登録した版が plan の差分にならない。イメージは `backend` のサービスで動いているものを使うので、確認で止めた版を `apply` が `encoder`・`notifier` に入れることはない。デプロイの途中に `apply` が重なって作り直すときも、`skip_destroy` で古い版を有効なまま残す
- `compute` のスタックは、`backend` のサービスがあることを前提にイメージを読む。何も無い所から作るときは、`ecs.tf` のイメージに ECR の URI を直接書いて `apply` し、作ったあとに戻す
- フロントは `frontend.yml` が main でビルドし、`assets/` は長くキャッシュし、それ以外は毎回確かめるようにして S3 に送り、キャッシュを消す

#### 監視

- CloudFront のメトリクスは us-east-1 にあるので、5xx のアラームと SNS のトピックは us-east-1 にも作る
- 予算の月 $140 の超過と費用の異常は、`prod/general/cost` がメールと us-east-1 の SNS で通知する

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
- `encoder` のタスクが `encode_videos --exit-idle` で DB を読み、1回のループで動画とオーディオの両方を処理する。変換するものが無くなったら終わる
- 変換前のファイルを S3 から一時フォルダに取り出して変換し、結果を S3 に置く。変換の決まりは [myus.md](myus.md) の「Video（動画）」「Audio（オーディオ）」
- `encoder` は自分のタスクで動くので、変換が重くても API の CPU とメモリには響かない
- `encoder` は通常の Fargate で動かす。止められても、`encode_status` は変換が終わってから書き換えるので、変換中の動画は次のタスクがもう一度拾う
- 終わる直前に作られた動画は、次に動画かオーディオを作ったときのタスクが拾う
- 1日に数回だけ動けばよい処理は、常に動くサービスにしない。EventBridge Scheduler からタスクを起動する。`notifier` がこの形

### コスト目安（東京リージョン・月額）

| 項目 | 目安 |
|---|---|
| ECS Fargate の `backend`（0.5 vCPU・1GB） | $18 |
| ECS Fargate の `worker`・`redis`（0.25 vCPU・0.5GB を2つ） | $18 |
| ECS Fargate の `encoder`（4 vCPU・8GB）。変換する間だけ | 使った分 |
| ECS Fargate の `live`（0.25 vCPU・0.5GB）。公開したあとだけ | $9 |
| Amazon IVS。配信した時間と見られた時間で決まる | 使った分 |
| 内部の ALB | $20 |
| NAT インスタンス t4g.nano + EBS 4GB | $4 |
| パブリック IPv4（1 個・NAT インスタンス） | $4 |
| RDS db.t4g.micro + 20GB | $20 |
| S3（100GB） | $3 |
| CloudFront | 無料枠（月 1TB）内なら $0 |
| Route 53・SES・SSM・CloudWatch | $2〜5 |
| **合計** | **約 $100** |

※ 料金は目安。正確な金額は AWS Pricing Calculator で確認する。

---

## フェーズ 2：成長期の構成（月 $200〜300 目安）

次のどれかに当てはまったら移行する。

- タスクの CPU・メモリが常に逼迫している。特に HLS 変換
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
| 実行環境 | ECS Fargate（`backend`・`worker`・`encoder`・`redis`・`live`） | **ECS Fargate**（`api` / `ws` / `worker` の 3 サービス、オートスケール） |
| 入口 | CloudFront → 内部の ALB | CloudFront + **WAF** → **ALB**（パスで `api` / `ws` に振り分け） |
| DB | RDS シングル AZ | RDS **Multi-AZ**（さらに伸びたら Aurora MySQL Serverless v2） |
| Redis | ECS のタスク | **ElastiCache for Valkey** |
| 非同期処理 | `worker`・`encoder`・`notifier`・`live` が DB を定期的に読む | **SQS** と DLQ → `worker` |
| 動画変換 | ffmpeg（`encoder` コンテナ） | **MediaConvert**（S3 へのアップロードをきっかけに実行、ABR 対応） |
| 有料のメディア | 配信しないバケットと署名付き URL | CloudFront の **署名付き Cookie** |
| 予約公開（`published_at`） | 定期処理は持たない。一覧・詳細・通知を取るときに `published_at` が今より前のものだけに絞る | **EventBridge Scheduler**（公開の瞬間に通知を送るなど、その時点で処理が要るようになったら） |
| 不適切コンテンツ対策 | なし | **Rekognition** のモデレーション（任意） |

### NAT Gateway を避ける工夫

フェーズ 2 でも、次の組み合わせで NAT Gateway を後回しにできる。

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
    ├── modules/              # 使い回すモジュール。vpc・ecr・cloudfront-oac・s3-private・sns-email・remote-state・ssm-secrets-parameters・cost・github-actions
    └── prod/
        ├── params/           # 環境の共通パラメータ
        ├── stacks.txt        # plan・apply するスタックの順
        ├── common/           # 環境の共通基盤。network・parameters・ecr・acm・chatbot
        ├── general/          # アカウント全体にかかるもの。cost・iam-role・audit
        └── products/
            └── myus/         # MyUs のリソース。media・frontend・database・compute・dns・mail・monitoring
```

- 環境は `prod` の 1 つで始める。`stg` は必要になってから `prod` と同じ形で足す
- 各スタックは `module "params"` で `prod/params` を読み、`local.p = module.params.params` として使う。`source` はスタックの深さに合わせる
- ほかのスタックの値は `modules/remote-state` にスタックのパスを渡し、`module.<スタック>.outputs` から読む

スタックの中のファイルは次のように分ける。

| ファイル | 書くもの |
|---|---|
| `terraform.tf` | backend・provider。このファイルがあるディレクトリをスタックとみなす |
| `locals.tf` | params・ほかのスタックから読む値・`locals` |
| `variables.tf` | 外から渡す変数だけ。無ければ作らない |
| `main.tf` | リソース。種類が増えたら `alb.tf`・`iam.tf` のように分け、`main.tf` は作らなくてよい |
| `outputs.tf` | ほかのスタックが読む値 |
| `moved.tf` | state の中の場所を移す `moved`。apply したら消してよい |

### 運用ルール

- state は S3 の `terraform-myus-prod` に保存し、`key` はスタックのパスにする。例は `general/cost/terraform.tfstate`。ロックには `use_lockfile = true` を使い、DynamoDB は使わない
- provider のバージョンは `version = "6.x.y"` の形で固定する
- provider の `default_tags` に `Env`・`Product`・`ManagedBy = "terraform"` を付ける
- AWS CLI のプロファイルは params の `profile` の `myus-prod`
- 公開リポジトリなので、メールアドレスなど公開したくない値は params に書かない。スタックの `variable` にして、Git 管理外の `terraform.tfvars` か `TF_VAR_<名前>` で渡す
- 公開リポジトリは Actions のログも公開されるので、公開したくない `variable` には `sensitive = true` を付けて plan に出さない
- `.github/workflows/infra.yml` で、PR では全スタックの `fmt`・`validate`・`plan`、main に `infra/` の変更がマージされたら全スタックの `apply` を流す。plan の結果はジョブのログで見る。`infra/` を変えていなくても、Actions の画面から main で手動実行すれば `apply` を流せる。最初の構築などで使う
- スタックは `infra/aws/prod/stacks.txt` の順に plan・apply する。ほかのスタックの outputs を読むスタックは、読まれる側より後に書く。スタックを足したら `stacks.txt` にも足す。足し忘れは `check` で止まる
- コンソールでの手作業による変更は禁止する。`infra.yml` が毎週月曜 9:00 JST に main で全スタックの `plan` を流し、コードと AWS に差分があればジョブを失敗させる。GitHub の失敗の通知で気づく。plan のロール `github-actions-terraform-plan` は、そのために main からも使えるようにしている

### コード化しないもの（手作業）

| 項目 | 対応 |
|---|---|
| AWS アカウントの作成・ルートユーザーの MFA・請求設定 | 最初に一度だけ手作業で行う |
| AWS の組織・SCP・Identity Center | 管理用のアカウントで手作業で行う。SCP の `RegionFloor` に `ap-northeast-1`・`chatbot:*`・`iam:PassRole` を、`UsEast1Partitional` に `cloudwatch:*`・`sns:*` を手で足してある。Chatbot の API は us-east-2 で動くため。東京で急に権限のエラーが出たら、まずここが戻されていないかを見る |
| state 用の S3 バケット（`terraform-myus-prod`） | 手作業で作り、バージョニングを有効にする |
| 環境変数の値 | 入れ物（`prod/common/parameters` の `/myus/prod/<名前>`）だけを Terraform で `FIXME` の値で作り、本当の値は `aws ssm put-parameter --profile myus-prod --type SecureString --overwrite --name /myus/prod/<名前> --value '...'` で入れ、デプロイし直す。Git にも state にも残らない（`value_wo`）。DB のパスワードは `prod/products/myus/database` が作って `/myus/prod/MYSQL_PASSWORD` に入れる。DB の接続先・メディアのバケットなど Terraform で決まる値は `prod/products/myus/compute` が `/myus/prod/` に入れる |
| SES の SMTP 用の IAM ユーザー | `ses-smtp-myus-prod` を手作業で作り、`myus.media` から送ることだけを許す。認証情報を SSM の `EMAIL_HOST_USER`・`EMAIL_HOST_PASSWORD` に入れる |
| SES の本番利用申請・サービスクォータの引き上げ | AWS に申請する |
| Slack のワークスペースの認可 | AWS のコンソールの Amazon Q Developer in chat applications で、Slack のワークスペースを一度だけ認可する。通知を受けるチャンネルには、Slack で `/invite @Amazon Q` を送ってアプリを入れる。チャンネルとのつなぎ方は `prod/common/chatbot` で管理する |
| ドメインの購入 | `myus.media` を Route 53 Domains で取った。自動更新・移管ロック・WHOIS の代理公開を有効にしてある（DNS レコードはコードで管理する） |
| main のブランチ保護 | GitHub の Settings の Rules で main に ruleset を作る。直接 push の禁止・管理者も例外にしない・ブランチが最新であること・必須チェックは `backend`・`frontend`・`infra`・`github-actions` の4つ。各ワークフローは PR で必ず動き、変更がない範囲のジョブはスキップされて成功になるので、docs だけの PR もマージできる |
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
        compute[11. compute<br/>ECS・ALB・CloudFront・VPC オリジン・IAM<br/>api.myus.media]
        dns[12. dns<br/>Route 53 のレコード<br/>フロント・api・media]
        mail[13. mail<br/>SES・DKIM・MAIL FROM・DMARC<br/>バウンス・苦情の SNS]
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

`ecr`・`cost`・`iam-role`・`audit`・`mail` はほかのスタックの outputs を読まない。`chatbot` は監視と費用の SNS を読むので、`common` にあるが最後に apply する。`iam-role` のデプロイ用のロールは、ECR のリポジトリ・ECS のサービス・タスクのロール・フロントのバケット・タスク定義・ロググループを名前の `myus-backend`・`myus-prod`・`myus-ecs-*-prod`・`myus-prod-frontend`・`myus-backend-prod`・`/ecs/myus-prod` で指している。

### リクエストの流れ

```mermaid
flowchart LR
    User[ユーザー]
    Stripe[Stripe]
    Internet[インターネット<br/>Stripe API・SES の SMTP・ECR・SSM など]

    subgraph aws[AWS ap-northeast-1]
        CF_FRONT[CloudFront フロント<br/>CachingOptimized<br/>無いパスは 404 で index.html]
        S3_FRONT[(S3<br/>myus-prod-frontend)]
        CF_API[CloudFront API<br/>キャッシュなし<br/>CloudFront-Forwarded-Proto を付ける]
        CF_MEDIA[CloudFront メディア<br/>CachingOptimized]
        S3[(S3<br/>myus-prod-media)]
        S3_HIRES[(S3<br/>myus-prod-hires<br/>配信しない)]
        S3_PICTURE[(S3<br/>myus-prod-picture<br/>配信しない)]
        S3_COMIC[(S3<br/>myus-prod-comic<br/>配信しない)]
        S3_LIVE[(S3<br/>myus-prod-live-recording<br/>配信しない)]
        IVS[Amazon IVS]
        SSM[SSM Parameter Store<br/>/myus/prod/]

        subgraph vpc[VPC 10.0.0.0/16]
            subgraph public[パブリックサブネット]
                NAT[NAT インスタンス<br/>myus-prod-nat・SG nat]
            end
            subgraph app[app サブネット・パブリック IP なし]
                ALB[内部の ALB<br/>myus-api-prod・SG alb]
                subgraph ecs[ECS Fargate myus-prod・SG task]
                    backend[backend<br/>uvicorn :8000]
                    worker[worker<br/>決済のイベント]
                    encoder[encoder<br/>HLS・MP3 の変換]
                    redis[(redis)]
                    notifier[notifier<br/>1日2回]
                    live[live<br/>ライブの監視]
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
    CF_API -->|VPC オリジン・HTTP :80<br/>CloudFront のプレフィックスリストだけ許可| ALB -->|:8000| backend
    User -->|HTTPS| CF_MEDIA -->|OAC| S3
    backend --> redis
    worker --> redis
    encoder --> redis
    notifier --> redis
    backend -->|チャンネルと配信キー| IVS
    live -->|配信を調べる・止める| IVS
    IVS -->|録画| S3_LIVE
    live -->|録画を読む| S3_LIVE
    User -->|署名付き URL で再生| IVS
    backend -->|:3306<br/>SG task からだけ許可| RDS
    worker --> RDS
    encoder --> RDS
    notifier --> RDS
    live --> RDS
    live -->|録画をアーカイブに写す| S3
    backend -->|アップロード| S3
    backend -->|ハイレゾの保存・署名付き URL| S3_HIRES
    User -->|署名付き URL で取得| S3_HIRES
    backend -->|画像の保存・署名付き URL| S3_PICTURE
    User -->|署名付き URL で取得| S3_PICTURE
    backend -->|漫画のページの保存・署名付き URL| S3_COMIC
    User -->|署名付き URL で取得| S3_COMIC
    encoder -->|元のファイルを取り出し・変換結果を置く| S3
    ecs -.起動のときに読む.-> SSM
    ecs -->|0.0.0.0/0| NAT --> Internet
```

### デプロイの流れ

```mermaid
sequenceDiagram
    autonumber
    actor Dev as 開発者
    participant GH as GitHub Actions
    participant AWS as AWS・Terraform の対象
    participant ECR as ECR<br/>myus-backend
    participant ECS as ECS<br/>myus-prod
    participant S3F as S3<br/>myus-prod-frontend

    Dev->>GH: PR を出す
    GH->>AWS: infra.yml check・plan・github-actions-terraform-plan
    Dev->>GH: main にマージ
    GH->>AWS: infra.yml apply・github-actions-terraform-apply<br/>stacks.txt の順
    Note over GH: BE が変わったら deploy.yml・github-actions-deploy
    GH->>GH: arm64 のイメージを作る
    GH->>ECR: コミットの SHA のタグで push
    GH->>ECS: backend のタスク定義を登録し直す
    GH->>ECS: 使い捨てのタスクで check_schema を流す
    GH->>ECS: worker のタスク定義を登録し直し、backend・worker のサービスを更新する
    ECS->>ECR: 新しいタスクがイメージを取る
    GH->>ECS: services-stable になるまで待つ
    GH->>ECS: /api/health と動画の一覧の応答を確かめ、だめなら前の版に戻す
    GH->>ECS: encoder・notifier・live のタスク定義を登録し直し、live のサービスを更新する
    Note over GH: FE が変わったら frontend.yml・github-actions-deploy
    GH->>GH: vite build
    GH->>S3F: assets/ と、それ以外を分けて sync
    GH->>AWS: CloudFront のキャッシュを消す
```

### 監視の流れ

アラームの SNS のトピックは、CloudFront のために東京と us-east-1 の 2 つある。GuardDuty の検出は別のセキュリティの SNS に送る。どの SNS も同じメールアドレスに送り、Amazon Q Developer in chat applications で Slack のチャンネルにも流す。

```mermaid
flowchart LR
    subgraph tokyo[ap-northeast-1]
        ALB[ALB<br/>ヘルスチェックを通る数]
        ECS[ECS<br/>サービスごとのメモリ]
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

    ALB --> Alarm
    ECS --> Alarm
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

手元からは Identity Center を使わず、IAM ユーザー `terraform` の鍵で MFA を使い、管理者のロール `myus-prod-admin` に切りかえて入る。`terraform` ユーザー自身は、このロールに入ることと自分の MFA の登録しかできない。ロールは `prod/general/iam-role` が作る。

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

### タスクに入る

`backend` のタスクには ECS Exec で入る。タスクはデプロイのたびに替わるので、サービスから引く。手元に Session Manager のプラグインが要る。

```bash
aws ecs execute-command --profile myus-prod --cluster myus-prod --container backend --interactive --command sh \
  --task "$(aws ecs list-tasks --profile myus-prod --cluster myus-prod --service-name backend --query 'taskArns[0]' --output text)"
```

### 前の版に戻す

デプロイが確認で失敗したときは、自動で前の版に戻るか、更新せずに止まる。デプロイが成功したあとに不具合が見つかったら、次の順で戻す。

1. 動いていた版のデプロイをやり直す。BE は `deploy.yml`、フロントは `frontend.yml`

```bash
gh run list --workflow deploy.yml --branch main --status success --limit 10
gh run rerun <戻したい版の ID>
```

2. 不具合の PR を revert する PR を出し、マージする。しないと、次のマージで不具合の版がまた出る

- BE の戻す版のイメージが ECR に残っていれば、ビルドはしない
- DB は戻らない。前の版が使う列を消していたら、やり直しは `check_schema` で止まる。列を消すのは、前の版に戻さないと決めてからにする
- `deploy` が `TaskDefinition is inactive` で失敗したら、`infra` の `apply` が終わってからやり直す
- インフラの変更は、revert する PR をマージして `apply` で戻す

今の版を見る。

```bash
aws ecs describe-services --cluster myus-prod --services backend worker --query 'services[].[serviceName,taskDefinition]' --output text --profile myus-prod --region ap-northeast-1
aws ecs describe-task-definition --task-definition <上のタスク定義> --query 'taskDefinition.containerDefinitions[0].image' --output text --profile myus-prod --region ap-northeast-1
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
- 決済の記録はこのバックアップとは別に、`payment_event`・`es_event` を消さずに残す。契約・取引・帳簿のテーブルは、`reproject` でイベントから作り直せる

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

マイグレーションは `myus/myus/db/migrations/` で Git の管理にしているが、デプロイでは流さない。本番の DB は次の手順で手作業で変える。最初のマイグレーションは流してある。本番の DB は、運営者の指示があるまで空にしない。

1. モデルを変えたら、PR に書いた `sqlmigrate` の SQL を、デプロイの前に `run_sql` で流す。列を消すときは、先に `ALTER TABLE <テーブル> MODIFY <列> <型> NULL` で NULL を許し、デプロイのあとに消す。値が必須のまま残すと、新しいコードの INSERT が失敗する。テーブルはデプロイのあとに消す。外部キーやインデックスを消す・変える SQL は、名前を本番に合わせてから流す。`sqlmigrate` は手元の DB の名前で SQL を作るが、本番には手で変えたときの名前が残っている。本番の名前は `SHOW CREATE TABLE <テーブル>` で見る
2. `compute/run-task.sh` が、`backend` のタスク定義で使い捨てのタスクを起動し、終わるまで待ってログと終了コードを出す。SQL は環境変数 `SQL` で渡し、`run_sql` が1文ずつ流す。ECS の上書きは 8KB までなので、大きい SQL は分けて流す

   ```bash
   SQL="$(cat change.sql)" infra/aws/prod/products/myus/compute/run-task.sh 'printf "%s" "$SQL" | python manage.py run_sql'
   ```

3. デプロイは、新しいイメージの `check_schema` で本番の DB とモデルを比べてから進む。テーブルや列が無い、消した列が値を必須にしているなど、読み書きが失敗するずれがあれば、サービスを更新せずに止まる。SQL を流してから、Actions の画面で `deploy` をやり直す
4. 流したら、その PR に「本番に流した」と日時をコメントで残す。どの SQL を流したかの記録は PR で持つ

### 本番の DB を読む

RDS には手元から直接つなげないので、TablePlus などで読むときは、Session Manager のポート転送で `backend` のタスクを通す。タスクがデプロイで替わると切れるが、つなぎ直すときに新しいタスクを引く。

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

2. database のスタックを apply したあと、ポート転送を通して読むだけのユーザーを作る。親のユーザーのパスワードは `/myus/prod/MYSQL_PASSWORD` から読む。パスワードをタスクのログに残さないよう、`run-task.sh` では流さない

   ```sql
   CREATE USER 'myus_readonly'@'%' IDENTIFIED BY '<readonly のパスワード>';
   GRANT SELECT, SHOW VIEW ON `myus`.* TO 'myus_readonly'@'%';
   ```

3. TablePlus に MySQL の接続を作る。Host は `127.0.0.1`、Port は `13306`、User は `myus_readonly`、Database は `myus`、Over SSH は使わない。パスワードは次で出す

   ```bash
   aws ssm get-parameter --profile myus-prod --name /myus/prod/readonly/MYSQL_PASSWORD --with-decryption --query Parameter.Value --output text
   ```

止めるときは `launchctl bootout "gui/$(id -u)/media.myus.db-tunnel"`、ログは `~/Library/Logs/myus-db-tunnel.log` にある。
