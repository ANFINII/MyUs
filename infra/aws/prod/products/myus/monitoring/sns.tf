resource "aws_sns_topic" "alarm" {
  name = "${local.name}-alarm"
}

resource "aws_sns_topic_subscription" "alarm" {
  count = nonsensitive(length(var.emails_for_alarm))

  topic_arn = aws_sns_topic.alarm.arn
  protocol  = "email"
  endpoint  = var.emails_for_alarm[count.index]
}

resource "aws_sns_topic" "alarm_us_east_1" {
  provider = aws.us_east_1

  name = "${local.name}-alarm"
}

resource "aws_sns_topic_subscription" "alarm_us_east_1" {
  provider = aws.us_east_1
  count    = nonsensitive(length(var.emails_for_alarm))

  topic_arn = aws_sns_topic.alarm_us_east_1.arn
  protocol  = "email"
  endpoint  = var.emails_for_alarm[count.index]
}

resource "aws_sns_topic" "security" {
  name = "${local.name}-security"
}

resource "aws_sns_topic_subscription" "security" {
  count = nonsensitive(length(var.emails_for_alarm))

  topic_arn = aws_sns_topic.security.arn
  protocol  = "email"
  endpoint  = var.emails_for_alarm[count.index]
}

data "aws_iam_policy_document" "security" {
  statement {
    sid       = "GuardDutyFindings"
    actions   = ["SNS:Publish"]
    resources = [aws_sns_topic.security.arn]

    principals {
      type        = "Service"
      identifiers = ["events.amazonaws.com"]
    }

    condition {
      test     = "ArnEquals"
      variable = "aws:SourceArn"
      values   = [aws_cloudwatch_event_rule.guardduty.arn]
    }
  }
}

resource "aws_sns_topic_policy" "security" {
  arn    = aws_sns_topic.security.arn
  policy = data.aws_iam_policy_document.security.json
}
