module "mail_event" {
  source = "../../../../modules/sns-email"

  name   = "${local.name}-mail-event"
  emails = var.emails_for_alarm
}

data "aws_caller_identity" "current" {}

data "aws_iam_policy_document" "mail_event" {
  statement {
    sid       = "SesEvents"
    actions   = ["SNS:Publish"]
    resources = [module.mail_event.arn]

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
  arn    = module.mail_event.arn
  policy = data.aws_iam_policy_document.mail_event.json
}

resource "aws_sesv2_configuration_set" "main" {
  configuration_set_name = local.name

  lifecycle {
    ignore_changes = [delivery_options]
  }
}

resource "aws_sesv2_configuration_set_event_destination" "mail_event" {
  configuration_set_name = aws_sesv2_configuration_set.main.configuration_set_name
  event_destination_name = "mail-event"

  event_destination {
    enabled              = true
    matching_event_types = ["BOUNCE", "COMPLAINT"]

    sns_destination {
      topic_arn = module.mail_event.arn
    }
  }
}
