data "aws_route53_zone" "main" {
  name = local.p.domain
}

resource "aws_route53_record" "cloudfront" {
  for_each = local.cloudfront_records

  zone_id = data.aws_route53_zone.main.zone_id
  name    = each.value.name
  type    = each.value.type

  alias {
    name                   = each.value.cloudfront_domain_name
    zone_id                = each.value.cloudfront_zone_id
    evaluate_target_health = false
  }
}
