data "terraform_remote_state" "media" {
  backend = "s3"

  config = {
    bucket  = "terraform-myus-prod"
    key     = "products/myus/media/terraform.tfstate"
    region  = "ap-northeast-1"
    profile = "myus-prod"
  }
}

data "terraform_remote_state" "frontend" {
  backend = "s3"

  config = {
    bucket  = "terraform-myus-prod"
    key     = "products/myus/frontend/terraform.tfstate"
    region  = "ap-northeast-1"
    profile = "myus-prod"
  }
}

data "terraform_remote_state" "compute" {
  backend = "s3"

  config = {
    bucket  = "terraform-myus-prod"
    key     = "products/myus/compute/terraform.tfstate"
    region  = "ap-northeast-1"
    profile = "myus-prod"
  }
}

locals {
  # params module variables
  p = module.params.params

  # media variables
  media = data.terraform_remote_state.media.outputs.media

  # frontend variables
  frontend = data.terraform_remote_state.frontend.outputs.frontend

  # compute variables
  api = data.terraform_remote_state.compute.outputs.api

  # dns variables
  cloudfront_domains = {
    (local.api.domain_name)             = local.api
    (local.media.domain_name)           = local.media
    (local.frontend.domain_name)        = local.frontend
    "www.${local.frontend.domain_name}" = local.frontend
  }

  cloudfront_records = merge([
    for name, cloudfront in local.cloudfront_domains : {
      for type in ["A", "AAAA"] : "${name}/${type}" => {
        name                   = name
        type                   = type
        cloudfront_domain_name = cloudfront.cloudfront_domain_name
        cloudfront_zone_id     = cloudfront.cloudfront_zone_id
      }
    }
  ]...)
}
