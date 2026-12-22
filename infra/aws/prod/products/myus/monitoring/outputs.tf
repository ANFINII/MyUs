output "sns_topic_arns" {
  value = {
    alarm           = module.alarm.arn
    alarm_us_east_1 = module.alarm_us_east_1.arn
    security        = module.security.arn
  }
}
