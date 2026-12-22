module "params" {
  source = "../../../params"
}

module "acm" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "common/acm"
}

locals {
  # params module variables
  p = module.params.params

  # acm variables
  acm = module.acm.outputs.acm

  # media variables
  cors_allowed_origins = ["https://${local.p.domain}", "https://www.${local.p.domain}"]
}
