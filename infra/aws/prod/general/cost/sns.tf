###
### 予算の超過と費用の異常: Slack に流すために SNS にも送る
###
resource "aws_sns_topic" "cost" {
  provider = aws.us_east_1

  name = "${local.p.base_name}-cost"
}

data "aws_iam_policy_document" "cost" {
  statement {
    sid       = "Budgets"
    actions   = ["SNS:Publish"]
    resources = [aws_sns_topic.cost.arn]

    principals {
      type        = "Service"
      identifiers = ["budgets.amazonaws.com"]
    }
  }

  statement {
    sid       = "CostAnomalyDetection"
    actions   = ["SNS:Publish"]
    resources = [aws_sns_topic.cost.arn]

    principals {
      type        = "Service"
      identifiers = ["costalerts.amazonaws.com"]
    }
  }
}

resource "aws_sns_topic_policy" "cost" {
  provider = aws.us_east_1

  arn    = aws_sns_topic.cost.arn
  policy = data.aws_iam_policy_document.cost.json
}
