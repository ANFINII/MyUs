locals {
  parameters = {
    DOMAIN_URL              = "https://api.${local.p.domain}"
    MYSQL_HOST              = local.mysql.host
    MYSQL_PORT              = tostring(local.mysql.port)
    MYSQL_DATABASE          = local.mysql.database
    MYSQL_USER              = local.mysql.user
    AWS_STORAGE_BUCKET_NAME = local.media.bucket_name
    HIRES_BUCKET_NAME       = local.hires.bucket_name
    PICTURE_BUCKET_NAME     = local.picture.bucket_name
    COMIC_BUCKET_NAME       = local.comic.bucket_name
    AWS_S3_REGION_NAME      = local.p.region
    MEDIA_DOMAIN            = local.media.domain_name

    LIVE_ENABLED                    = local.is_live_enabled ? "True" : "False"
    LIVE_CHANNEL_PREFIX             = "myus-live-${local.p.env}"
    IVS_RECORDING_CONFIGURATION_ARN = aws_ivs_recording_configuration.live.arn
    IVS_RECORDING_BUCKET_NAME       = aws_s3_bucket.live_recording.id
  }
}

resource "aws_ssm_parameter" "api" {
  for_each = local.parameters

  name  = "${local.parameter_store_name_prefix}${each.key}"
  type  = "String"
  value = each.value

  tags = {
    Name = "${local.parameter_store_name_prefix}${each.key}"
  }
}
