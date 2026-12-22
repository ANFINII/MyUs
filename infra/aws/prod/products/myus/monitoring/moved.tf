moved {
  from = aws_sns_topic.alarm
  to   = module.alarm.aws_sns_topic.main
}

moved {
  from = aws_sns_topic_subscription.alarm
  to   = module.alarm.aws_sns_topic_subscription.main
}

moved {
  from = aws_sns_topic.alarm_us_east_1
  to   = module.alarm_us_east_1.aws_sns_topic.main
}

moved {
  from = aws_sns_topic_subscription.alarm_us_east_1
  to   = module.alarm_us_east_1.aws_sns_topic_subscription.main
}

moved {
  from = aws_sns_topic.security
  to   = module.security.aws_sns_topic.main
}

moved {
  from = aws_sns_topic_subscription.security
  to   = module.security.aws_sns_topic_subscription.main
}
