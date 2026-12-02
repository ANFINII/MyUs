###
### Slack のチャンネルごとに、流す SNS トピックを決める。同じチャンネルの ID はまとめて 1 つの設定にする。アプリのエラーは Sentry から直接送る
###
locals {
  sns_topic_arns = {
    resource = [local.monitoring_sns_topic_arns.alarm, local.monitoring_sns_topic_arns.alarm_us_east_1]
    cost     = [local.cost_sns_topic_arn]
    security = [local.monitoring_sns_topic_arns.security]
  }

  channel_sns_topic_arns = {
    for kind, arns in local.sns_topic_arns : nonsensitive(var.slack.channel_ids[kind]) => arns...
  }
}

resource "awscc_chatbot_slack_channel_configuration" "this" {
  for_each = local.channel_sns_topic_arns

  configuration_name = "${local.p.base_name}-${each.key}"
  iam_role_arn       = aws_iam_role.chatbot.arn
  slack_workspace_id = var.slack.workspace_id
  slack_channel_id   = each.key
  guardrail_policies = ["arn:aws:iam::aws:policy/ReadOnlyAccess"]
  logging_level      = "NONE"
  sns_topic_arns     = flatten(each.value)
}
