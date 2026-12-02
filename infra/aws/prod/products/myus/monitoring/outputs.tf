output "sns_topic_arns" {
  value = {
    alarm           = aws_sns_topic.alarm.arn
    alarm_us_east_1 = aws_sns_topic.alarm_us_east_1.arn
    security        = aws_sns_topic.security.arn
  }
}
