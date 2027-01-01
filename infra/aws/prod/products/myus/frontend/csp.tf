locals {
  media_url      = "https://media.${local.p.domain}"
  s3_urls        = { for name in ["media", "hires", "picture", "comic"] : name => "https://${local.p.base_name}-${name}.s3.amazonaws.com https://${local.p.base_name}-${name}.s3.${local.p.region}.amazonaws.com" }
  s3_private_url = "${local.s3_urls.hires} ${local.s3_urls.picture} ${local.s3_urls.comic}"
  live_url       = "https://*.live-video.net"

  csp = join("; ", [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: ${local.media_url} ${local.s3_private_url}",
    "media-src 'self' blob: ${local.media_url} ${local.s3_urls.hires} ${local.live_url}",
    "connect-src 'self' https://api.${local.p.domain} wss://api.${local.p.domain} ${local.media_url} ${local.s3_urls.media} ${local.s3_private_url} ${local.live_url} https://o4512530087870464.ingest.us.sentry.io https://zipcloud.ibsnet.co.jp",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "report-uri https://o4512530087870464.ingest.us.sentry.io/api/4512530105171968/security/?sentry_key=8976a522631a82f655332ec239563ea2",
  ])
}

resource "aws_cloudfront_response_headers_policy" "frontend" {
  name = "frontend-${local.p.env}"

  security_headers_config {
    content_type_options {
      override = true
    }

    frame_options {
      frame_option = "SAMEORIGIN"
      override     = false
    }

    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = false
    }

    strict_transport_security {
      access_control_max_age_sec = 31536000
      override                   = false
    }

    xss_protection {
      protection = true
      mode_block = true
      override   = false
    }
  }

  custom_headers_config {
    items {
      header   = "Content-Security-Policy-Report-Only"
      value    = local.csp
      override = true
    }
  }
}
