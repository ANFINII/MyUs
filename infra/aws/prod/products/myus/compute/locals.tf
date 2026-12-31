module "params" {
  source = "../../../params"
}

module "acm" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "common/acm"
}

module "network" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "common/network"
}

module "parameters" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "common/parameters"
}

module "database" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "products/myus/database"
}

module "media" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "products/myus/media"
}

data "aws_caller_identity" "current" {}

locals {
  # params module variables
  p = module.params.params

  # acm variables
  acm = module.acm.outputs.acm

  # network variables
  vpc                = module.network.outputs.vpc
  security_group_ids = module.network.outputs.security_group_ids

  # parameters variables
  parameter_store_name_prefix = module.parameters.outputs.parameter_store_name_prefix
  ssm_secret_parameters       = module.parameters.outputs.ssm_secret_parameters

  # database variables
  mysql = module.database.outputs.mysql

  # media variables
  media   = module.media.outputs.media
  hires   = module.media.outputs.hires
  picture = module.media.outputs.picture
  comic   = module.media.outputs.comic

  name        = "myus-${local.p.env}"
  account_id  = data.aws_caller_identity.current.account_id
  bucket_arns = [for bucket in [local.media, local.hires, local.picture, local.comic] : bucket.bucket_arn]
}
