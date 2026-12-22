moved {
  from = aws_s3_bucket.hires
  to   = module.private["hires"].aws_s3_bucket.main
}

moved {
  from = aws_s3_bucket_public_access_block.hires
  to   = module.private["hires"].aws_s3_bucket_public_access_block.main
}

moved {
  from = aws_s3_bucket_ownership_controls.hires
  to   = module.private["hires"].aws_s3_bucket_ownership_controls.main
}

moved {
  from = aws_s3_bucket_versioning.hires
  to   = module.private["hires"].aws_s3_bucket_versioning.main
}

moved {
  from = aws_s3_bucket_lifecycle_configuration.hires
  to   = module.private["hires"].aws_s3_bucket_lifecycle_configuration.main
}

moved {
  from = aws_s3_bucket_policy.hires
  to   = module.private["hires"].aws_s3_bucket_policy.main
}

moved {
  from = aws_s3_bucket.picture
  to   = module.private["picture"].aws_s3_bucket.main
}

moved {
  from = aws_s3_bucket_public_access_block.picture
  to   = module.private["picture"].aws_s3_bucket_public_access_block.main
}

moved {
  from = aws_s3_bucket_ownership_controls.picture
  to   = module.private["picture"].aws_s3_bucket_ownership_controls.main
}

moved {
  from = aws_s3_bucket_versioning.picture
  to   = module.private["picture"].aws_s3_bucket_versioning.main
}

moved {
  from = aws_s3_bucket_lifecycle_configuration.picture
  to   = module.private["picture"].aws_s3_bucket_lifecycle_configuration.main
}

moved {
  from = aws_s3_bucket_policy.picture
  to   = module.private["picture"].aws_s3_bucket_policy.main
}

moved {
  from = aws_s3_bucket.comic
  to   = module.private["comic"].aws_s3_bucket.main
}

moved {
  from = aws_s3_bucket_public_access_block.comic
  to   = module.private["comic"].aws_s3_bucket_public_access_block.main
}

moved {
  from = aws_s3_bucket_ownership_controls.comic
  to   = module.private["comic"].aws_s3_bucket_ownership_controls.main
}

moved {
  from = aws_s3_bucket_versioning.comic
  to   = module.private["comic"].aws_s3_bucket_versioning.main
}

moved {
  from = aws_s3_bucket_lifecycle_configuration.comic
  to   = module.private["comic"].aws_s3_bucket_lifecycle_configuration.main
}

moved {
  from = aws_s3_bucket_policy.comic
  to   = module.private["comic"].aws_s3_bucket_policy.main
}
