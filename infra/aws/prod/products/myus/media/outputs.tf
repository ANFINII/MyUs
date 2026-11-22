output "hires" {
  value = {
    bucket_name = aws_s3_bucket.hires.bucket
    bucket_arn  = aws_s3_bucket.hires.arn
  }
}

output "comic" {
  value = {
    bucket_name = aws_s3_bucket.comic.bucket
    bucket_arn  = aws_s3_bucket.comic.arn
  }
}

output "picture" {
  value = {
    bucket_name = aws_s3_bucket.picture.bucket
    bucket_arn  = aws_s3_bucket.picture.arn
  }
}

output "media" {
  value = {
    bucket_name     = module.media.s3.bucket
    bucket_arn      = module.media.s3.arn
    domain_name     = "media.${local.p.domain}"
    distribution_id = module.media.distribution_id

    cloudfront_domain_name = module.media.domain_name
    cloudfront_zone_id     = module.media.zone_id
  }
}
