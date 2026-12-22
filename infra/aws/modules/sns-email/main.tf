resource "aws_sns_topic" "main" {
  name = var.name
}

resource "aws_sns_topic_subscription" "main" {
  count = nonsensitive(length(var.emails))

  topic_arn = aws_sns_topic.main.arn
  protocol  = "email"
  endpoint  = var.emails[count.index]
}
