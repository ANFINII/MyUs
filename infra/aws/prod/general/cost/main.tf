module "common" {
  source = "../../../modules/cost"

  name                          = "common"
  emails                        = var.emails_for_cost
  sns_topic_arns                = [aws_sns_topic.cost.arn]
  monthly_limit_dollar          = 140
  cost_anomaly_threshold_dollar = 5
}
