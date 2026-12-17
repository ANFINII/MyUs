###
### frontend
###

terraform {
  backend "s3" {
    bucket       = "terraform-myus-prod"
    key          = "products/myus/frontend/terraform.tfstate"
    region       = "ap-northeast-1"
    use_lockfile = true
    profile      = "myus-prod"
  }
  required_version = ">= 1.14.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.73.0"
    }
  }
}

provider "aws" {
  region  = local.p.region
  profile = local.p.profile

  default_tags {
    tags = {
      Env       = local.p.env
      Product   = "myus"
      ManagedBy = "terraform"
    }
  }
}

module "params" {
  source = "../../.."
}

data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

data "aws_cloudfront_response_headers_policy" "security_headers" {
  name = "Managed-SecurityHeadersPolicy"
}

resource "aws_cloudfront_origin_access_control" "frontend" {
  name                              = "frontend-${local.p.env}"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_function" "ogp" {
  name    = "myus-ogp-${local.p.env}"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = templatefile("${path.module}/ogp.js", { api_domain = "api.${local.p.domain}" })
}

module "frontend" {
  source = "../../../../modules/cloudfront-oac"

  bucket_name                         = "${local.p.base_name}-frontend"
  domain_name                         = local.p.domain
  alternate_domain_names              = ["www.${local.p.domain}"]
  acm_certificate_arn                 = local.acm.cloudfront_certificate_arn
  cloudfront_origin_access_control_id = aws_cloudfront_origin_access_control.frontend.id
  cache_policy_id                     = data.aws_cloudfront_cache_policy.caching_optimized.id
  response_headers_policy_id          = data.aws_cloudfront_response_headers_policy.security_headers.id
  is_spa                              = true
  viewer_request_function_arn         = aws_cloudfront_function.ogp.arn
  noncurrent_version_expiration_days  = 7
}
