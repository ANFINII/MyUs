module "params" {
  source = "../../../params"
}

module "media" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "products/myus/media"
}

module "frontend" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "products/myus/frontend"
}

module "compute" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "products/myus/compute"
}

locals {
  # params module variables
  p = module.params.params

  # media variables
  media = module.media.outputs.media

  # frontend variables
  frontend = module.frontend.outputs.frontend

  # compute variables
  api = module.compute.outputs.api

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
