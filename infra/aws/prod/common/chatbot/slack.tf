###
### Slack のチャンネルごとに、流す SNS トピックを決める。アプリのエラーは Sentry から直接送る
###
resource "awscc_chatbot_slack_channel_configuration" "resource" {
  configuration_name = "${local.p.base_name}-resource"
  iam_role_arn       = aws_iam_role.chatbot.arn
  slack_workspace_id = var.slack.workspace_id
  slack_channel_id   = var.slack.channel_ids.resource
  guardrail_policies = ["arn:aws:iam::aws:policy/ReadOnlyAccess"]
  logging_level      = "NONE"
  sns_topic_arns = [
    local.monitoring_sns_topic_arns.alarm,
    local.monitoring_sns_topic_arns.alarm_us_east_1,
  ]
}

resource "awscc_chatbot_slack_channel_configuration" "cost" {
  configuration_name = "${local.p.base_name}-cost"
  iam_role_arn       = aws_iam_role.chatbot.arn
  slack_workspace_id = var.slack.workspace_id
  slack_channel_id   = var.slack.channel_ids.cost
  guardrail_policies = ["arn:aws:iam::aws:policy/ReadOnlyAccess"]
  logging_level      = "NONE"
  sns_topic_arns     = [local.cost_sns_topic_arn]
}

resource "awscc_chatbot_slack_channel_configuration" "security" {
  configuration_name = "${local.p.base_name}-security"
  iam_role_arn       = aws_iam_role.chatbot.arn
  slack_workspace_id = var.slack.workspace_id
  slack_channel_id   = var.slack.channel_ids.security
  guardrail_policies = ["arn:aws:iam::aws:policy/ReadOnlyAccess"]
  logging_level      = "NONE"
  sns_topic_arns     = [local.monitoring_sns_topic_arns.security]
}
