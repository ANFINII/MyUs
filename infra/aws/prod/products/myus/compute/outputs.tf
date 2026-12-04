output "api" {
  value = {
    domain_name     = "api.${local.p.domain}"
    distribution_id = aws_cloudfront_distribution.api.id

    cloudfront_domain_name = aws_cloudfront_distribution.api.domain_name
    cloudfront_zone_id     = aws_cloudfront_distribution.api.hosted_zone_id
  }
}

output "ecs" {
  value = {
    cluster_name   = aws_ecs_cluster.main.name
    alb_arn        = aws_lb.api.arn
    alb_arn_suffix = aws_lb.api.arn_suffix
    tg_arn_suffix  = aws_lb_target_group.backend.arn_suffix
    alb_dns_name   = aws_lb.api.dns_name
    log_group_name = aws_cloudwatch_log_group.ecs.name
  }
}
