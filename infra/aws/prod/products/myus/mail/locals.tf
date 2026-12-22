module "params" {
  source = "../../../params"
}

locals {
  # params module variables
  p = module.params.params

  name             = "myus-${local.p.env}"
  mail_from_domain = "mail.${local.p.domain}"
}
