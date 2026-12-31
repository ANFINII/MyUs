module "params" {
  source = "../../params"
}

data "aws_caller_identity" "current" {}

locals {
  # params module variables
  p = module.params.params

  account_id             = data.aws_caller_identity.current.account_id
  github_repository      = "ANFINII/MyUs"
  terraform_state_bucket = "terraform-myus-prod"
}
