module "params" {
  source = "../../params"
}

locals {
  # params module variables
  p = module.params.params
}
