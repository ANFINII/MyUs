output "hires" {
  value = {
    bucket_name = module.private["hires"].s3.bucket
    bucket_arn  = module.private["hires"].s3.arn
  }
}

output "comic" {
  value = {
    bucket_name = module.private["comic"].s3.bucket
    bucket_arn  = module.private["comic"].s3.arn
  }
}

output "picture" {
  value = {
    bucket_name = module.private["picture"].s3.bucket
    bucket_arn  = module.private["picture"].s3.arn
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
