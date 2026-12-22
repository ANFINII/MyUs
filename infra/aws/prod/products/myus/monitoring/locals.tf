module "params" {
  source = "../../../params"
}

module "database" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "products/myus/database"
}

module "compute" {
  source = "../../../../modules/remote-state"

  params = local.p
  stack  = "products/myus/compute"
}

locals {
  # params module variables
  p = module.params.params

  # database variables
  mysql = module.database.outputs.mysql

  # compute variables
  api = module.compute.outputs.api
  ecs = module.compute.outputs.ecs

  name = "myus-${local.p.env}"
}
