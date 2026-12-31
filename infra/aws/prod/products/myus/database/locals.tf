module "params" {
  source = "../../../params"
}

module "network" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "common/network"
}

locals {
  # params module variables
  p = module.params.params

  # network variables
  vpc                = module.network.outputs.vpc
  security_group_ids = module.network.outputs.security_group_ids

  name = "myus-${local.p.env}"
}
