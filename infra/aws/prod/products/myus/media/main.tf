data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

resource "aws_cloudfront_response_headers_policy" "media" {
  name = "media-${local.p.env}"

  cors_config {
    access_control_allow_credentials = false
    origin_override                  = true

    access_control_allow_headers {
      items = ["*"]
    }

    access_control_allow_methods {
      items = ["GET", "HEAD", "OPTIONS"]
    }

    access_control_allow_origins {
      items = local.cors_allowed_origins
    }
  }

  security_headers_config {
    content_type_options {
      override = true
    }
  }
}

resource "aws_cloudfront_origin_access_control" "media" {
  name                              = "media-${local.p.env}"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_function" "cache" {
  name    = "myus-media-cache-${local.p.env}"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = file("${path.module}/cache.js")
}

resource "aws_cloudfront_key_value_store" "media" {
  name = "myus-media-${local.p.env}"
}

resource "aws_cloudfront_function" "token" {
  name                         = "myus-media-token-${local.p.env}"
  runtime                      = "cloudfront-js-2.0"
  publish                      = true
  code                         = file("${path.module}/token.js")
  key_value_store_associations = [aws_cloudfront_key_value_store.media.arn]
}

module "media" {
  source = "../../../../modules/cloudfront-oac"

  bucket_name                         = "${local.p.base_name}-media"
  domain_name                         = "media.${local.p.domain}"
  acm_certificate_arn                 = local.acm.cloudfront_certificate_arn
  cloudfront_origin_access_control_id = aws_cloudfront_origin_access_control.media.id
  cache_policy_id                     = data.aws_cloudfront_cache_policy.caching_optimized.id
  response_headers_policy_id          = aws_cloudfront_response_headers_policy.media.id
  cors_allowed_origins                = local.cors_allowed_origins
  viewer_request_function_arn         = aws_cloudfront_function.token.arn
  viewer_response_function_arn        = aws_cloudfront_function.cache.arn
}

resource "aws_s3_object" "default_image" {
  for_each = toset(["myus-banner.png", "user_icon.png"])

  bucket       = module.media.s3.bucket
  key          = "static/img/${each.key}"
  source       = "${path.module}/../../../../../../myus/static/img/${each.key}"
  source_hash  = filemd5("${path.module}/../../../../../../myus/static/img/${each.key}")
  content_type = "image/png"
}
