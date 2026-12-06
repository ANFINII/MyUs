resource "aws_cloudwatch_log_metric_filter" "error" {
  name           = "${local.name}-error"
  log_group_name = local.ecs.log_group_name
  pattern        = "{ $.level = \"error\" }"

  metric_transformation {
    name      = "ErrorCount"
    namespace = "MyUs/${local.p.env}"
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "error" {
  alarm_name          = "${local.name}-error"
  alarm_description   = "アプリがエラーのログを出した。決済の webhook・イベントの処理の失敗も含む"
  namespace           = "MyUs/${local.p.env}"
  metric_name         = "ErrorCount"
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 1
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alarm.arn]
  ok_actions          = [aws_sns_topic.alarm.arn]

  depends_on = [aws_cloudwatch_log_metric_filter.error]
}

resource "aws_cloudwatch_log_metric_filter" "worker_alive" {
  name           = "${local.name}-worker-alive"
  log_group_name = local.ecs.log_group_name
  pattern        = "{ $.message = \"worker alive\" }"

  metric_transformation {
    name      = "WorkerAlive"
    namespace = "MyUs/${local.p.env}"
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "worker_alive" {
  alarm_name          = "${local.name}-worker-alive"
  alarm_description   = "worker が決済のイベントを処理する繰り返しのログを出していない。worker が止まっている"
  namespace           = "MyUs/${local.p.env}"
  metric_name         = "WorkerAlive"
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 2
  comparison_operator = "LessThanThreshold"
  threshold           = 1
  treat_missing_data  = "breaching"
  alarm_actions       = [aws_sns_topic.alarm.arn]
  ok_actions          = [aws_sns_topic.alarm.arn]

  depends_on = [aws_cloudwatch_log_metric_filter.worker_alive]
}

resource "aws_cloudwatch_log_metric_filter" "payment_event_pending" {
  name           = "${local.name}-payment-event-pending"
  log_group_name = local.ecs.log_group_name
  pattern        = "{ $.message = \"worker alive\" }"

  metric_transformation {
    name      = "PaymentEventPending"
    namespace = "MyUs/${local.p.env}"
    value     = "$.data.pending"
  }
}

resource "aws_cloudwatch_metric_alarm" "payment_event_pending" {
  alarm_name          = "${local.name}-payment-event-pending"
  alarm_description   = "worker が一度に処理する上限まで、反映していない決済のイベントが溜まり続けている"
  namespace           = "MyUs/${local.p.env}"
  metric_name         = "PaymentEventPending"
  statistic           = "Minimum"
  period              = 60
  evaluation_periods  = 5
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 100
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alarm.arn]
  ok_actions          = [aws_sns_topic.alarm.arn]

  depends_on = [aws_cloudwatch_log_metric_filter.payment_event_pending]
}
