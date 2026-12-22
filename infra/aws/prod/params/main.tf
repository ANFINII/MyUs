locals {
  env       = "prod"
  region    = "ap-northeast-1"
  base_name = "myus-prod"
  domain    = "myus.media"
}

locals {
  params = {
    base_name = local.base_name
    env       = local.env
    region    = local.region
    profile   = local.base_name
    domain    = local.domain

    vpc_cidr16 = "10.0"

    # UTC。JST の 3:00〜4:00 にバックアップ、日曜 4:00〜5:00 にメンテナンス
    backup_window      = "18:00-19:00"
    maintenance_window = "sat:19:00-sat:20:00"

    # UTC。AWS Backup は JST の 5:00 に日ごと、毎月1日の 5:00 に月ごと。RDS の自動バックアップとメンテナンスの後にする
    backup_daily_schedule   = "cron(0 20 * * ? *)"
    backup_monthly_schedule = "cron(0 20 1 * ? *)"
  }
}
