module "params" {
  source = "../../params"
}

locals {
  # params module variables
  p = module.params.params

  # vpc module variables
  vpc = module.vpc
}
