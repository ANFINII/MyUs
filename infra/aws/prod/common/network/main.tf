module "vpc" {
  source = "../../../modules/vpc"

  name       = local.p.base_name
  region     = local.p.region
  vpc_cidr16 = local.p.vpc_cidr16
}
