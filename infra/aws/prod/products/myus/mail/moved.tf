moved {
  from = aws_sns_topic.mail_event
  to   = module.mail_event.aws_sns_topic.main
}

moved {
  from = aws_sns_topic_subscription.mail_event
  to   = module.mail_event.aws_sns_topic_subscription.main
}
