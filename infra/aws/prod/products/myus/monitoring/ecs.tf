resource "aws_cloudwatch_metric_alarm" "alb_healthy_host" {
  alarm_name          = "${local.name}-alb-healthy-host"
  alarm_description   = "ALB のヘルスチェックを通る backend のタスクが無い。API が返せていない"
  namespace           = "AWS/ApplicationELB"
  metric_name         = "HealthyHostCount"
  statistic           = "Minimum"
  period              = 60
  evaluation_periods  = 3
  comparison_operator = "LessThanThreshold"
  threshold           = 1
  treat_missing_data  = "breaching"
  alarm_actions       = [aws_sns_topic.alarm.arn]
  ok_actions          = [aws_sns_topic.alarm.arn]

  dimensions = {
    LoadBalancer = local.ecs.alb_arn_suffix
    TargetGroup  = local.ecs.tg_arn_suffix
  }
}

resource "aws_cloudwatch_metric_alarm" "ecs_memory" {
  for_each = toset(["backend", "worker", "encoder", "redis"])

  alarm_name          = "${local.name}-ecs-${each.key}-memory"
  alarm_description   = "ECS の ${each.key} のメモリの使用率が高い。上限を超えるとタスクが落ちて上がり直す"
  namespace           = "AWS/ECS"
  metric_name         = "MemoryUtilization"
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 3
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 90
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alarm.arn]
  ok_actions          = [aws_sns_topic.alarm.arn]

  dimensions = {
    ClusterName = local.ecs.cluster_name
    ServiceName = each.key
  }
}
