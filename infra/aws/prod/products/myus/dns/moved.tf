moved {
  from = aws_route53_record.api_a
  to   = aws_route53_record.cloudfront["api.myus.media/A"]
}

moved {
  from = aws_route53_record.api_aaaa
  to   = aws_route53_record.cloudfront["api.myus.media/AAAA"]
}

moved {
  from = aws_route53_record.media_a
  to   = aws_route53_record.cloudfront["media.myus.media/A"]
}

moved {
  from = aws_route53_record.media_aaaa
  to   = aws_route53_record.cloudfront["media.myus.media/AAAA"]
}

moved {
  from = aws_route53_record.frontend_a["myus.media"]
  to   = aws_route53_record.cloudfront["myus.media/A"]
}

moved {
  from = aws_route53_record.frontend_aaaa["myus.media"]
  to   = aws_route53_record.cloudfront["myus.media/AAAA"]
}

moved {
  from = aws_route53_record.frontend_a["www.myus.media"]
  to   = aws_route53_record.cloudfront["www.myus.media/A"]
}

moved {
  from = aws_route53_record.frontend_aaaa["www.myus.media"]
  to   = aws_route53_record.cloudfront["www.myus.media/AAAA"]
}
