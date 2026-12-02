variable "slack" {
  description = "Slack のワークスペースとチャンネルの ID。公開リポジトリなので terraform.tfvars（Git 管理外）か TF_VAR_slack で渡す"
  type = object({
    workspace_id = string
    channel_ids = object({
      resource = string
      cost     = string
      security = string
    })
  })
  sensitive = true
}

data "terraform_remote_state" "cost" {
  backend = "s3"

  config = {
    bucket  = "terraform-myus-prod"
    key     = "general/cost/terraform.tfstate"
    region  = "ap-northeast-1"
    profile = "myus-prod"
  }
}

data "terraform_remote_state" "monitoring" {
  backend = "s3"

  config = {
    bucket  = "terraform-myus-prod"
    key     = "products/myus/monitoring/terraform.tfstate"
    region  = "ap-northeast-1"
    profile = "myus-prod"
  }
}

locals {
  # params module variables
  p = module.params.params

  # cost variables
  cost_sns_topic_arn = data.terraform_remote_state.cost.outputs.sns_topic_arn

  # monitoring variables
  monitoring_sns_topic_arns = data.terraform_remote_state.monitoring.outputs.sns_topic_arns
}
