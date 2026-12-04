output "api" {
  value = {
    instance_id     = aws_instance.api.id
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
    alb_dns_name   = aws_lb.api.dns_name
    log_group_name = aws_cloudwatch_log_group.ecs.name
  }
}
