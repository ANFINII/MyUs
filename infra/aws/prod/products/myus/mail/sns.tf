resource "aws_sns_topic" "mail_event" {
  name = "${local.name}-mail-event"
}

resource "aws_sns_topic_subscription" "mail_event" {
  count = nonsensitive(length(var.emails_for_alarm))

  topic_arn = aws_sns_topic.mail_event.arn
  protocol  = "email"
  endpoint  = var.emails_for_alarm[count.index]
}

data "aws_caller_identity" "current" {}

data "aws_iam_policy_document" "mail_event" {
  statement {
    sid       = "SesEvents"
    actions   = ["SNS:Publish"]
    resources = [aws_sns_topic.mail_event.arn]

    principals {
      type        = "Service"
      identifiers = ["ses.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceAccount"
      values   = [data.aws_caller_identity.current.account_id]
    }
  }
}

resource "aws_sns_topic_policy" "mail_event" {
  arn    = aws_sns_topic.mail_event.arn
  policy = data.aws_iam_policy_document.mail_event.json
}

resource "aws_sesv2_configuration_set" "main" {
  configuration_set_name = local.name
}

resource "aws_sesv2_configuration_set_event_destination" "mail_event" {
  configuration_set_name = aws_sesv2_configuration_set.main.configuration_set_name
  event_destination_name = "mail-event"

  event_destination {
    enabled              = true
    matching_event_types = ["BOUNCE", "COMPLAINT"]

    sns_destination {
      topic_arn = aws_sns_topic.mail_event.arn
    }
  }
}
