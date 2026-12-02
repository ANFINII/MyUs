###
### GuardDuty の検出: 重要度が中以上のものをセキュリティの SNS に送る
###
resource "aws_cloudwatch_event_rule" "guardduty" {
  name = "${local.name}-guardduty"
  event_pattern = jsonencode({
    source      = ["aws.guardduty"]
    detail-type = ["GuardDuty Finding"]
    detail = {
      severity = [{ numeric = [">=", 4] }]
    }
  })
}

resource "aws_cloudwatch_event_target" "guardduty" {
  rule = aws_cloudwatch_event_rule.guardduty.name
  arn  = aws_sns_topic.security.arn
}
