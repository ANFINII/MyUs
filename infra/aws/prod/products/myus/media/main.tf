###
### media
###

terraform {
  backend "s3" {
    bucket       = "terraform-myus-prod"
    key          = "products/myus/media/terraform.tfstate"
    region       = "ap-northeast-1"
    use_lockfile = true
    profile      = "myus-prod"
  }
  required_version = ">= 1.14.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.33.0"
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
}

resource "aws_cloudfront_origin_access_control" "media" {
  name                              = "media-${local.p.env}"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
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
}
