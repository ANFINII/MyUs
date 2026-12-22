module "alarm" {
  source = "../../../../modules/sns-email"

  name   = "${local.name}-alarm"
  emails = var.emails_for_alarm
}

module "alarm_us_east_1" {
  source = "../../../../modules/sns-email"

  providers = {
    aws = aws.us_east_1
  }

  name   = "${local.name}-alarm"
  emails = var.emails_for_alarm
}

module "security" {
  source = "../../../../modules/sns-email"

  name   = "${local.name}-security"
  emails = var.emails_for_alarm
}

data "aws_iam_policy_document" "security" {
  statement {
    sid       = "GuardDutyFindings"
    actions   = ["SNS:Publish"]
    resources = [module.security.arn]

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
  arn    = module.security.arn
  policy = data.aws_iam_policy_document.security.json
}
