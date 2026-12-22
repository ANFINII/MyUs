module "params" {
  source = "../../params"
}

module "cost" {
  source = "../../../modules/remote-state"

  params = local.p
  stack  = "general/cost"
}

module "monitoring" {
  source = "../../../modules/remote-state"

  params = local.p
  stack  = "products/myus/monitoring"
}

locals {
  # params module variables
  p = module.params.params

  # cost variables
  cost_sns_topic_arn = module.cost.outputs.sns_topic_arn

  # monitoring variables
  monitoring_sns_topic_arns = module.monitoring.outputs.sns_topic_arns
}
