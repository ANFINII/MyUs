module "params" {
  source = "../../params"
}

data "aws_caller_identity" "current" {}

locals {
  # params module variables
  p = module.params.params

  name       = "${local.p.base_name}-cloudtrail"
  account_id = data.aws_caller_identity.current.account_id
}
