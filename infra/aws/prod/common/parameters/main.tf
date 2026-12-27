module "ssm_secrets_parameters" {
  source = "../../../modules/ssm-secrets-parameters"

  product_name = "myus"
  env          = local.p.env
  key_id       = "alias/aws/ssm"

  secret_parameters = [
    "SECRET_KEY",
    "REDIS_PASSWORD",
    "EMAIL_HOST_USER",
    "EMAIL_HOST_PASSWORD",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "STRIPE_PUBLIC_KEY",
    "ALLOWED_HOSTS",
    "CORS_ALLOWED_ORIGINS",
    "CSRF_TRUSTED_ORIGINS",
    "FRONTEND_URL",
    "EMAIL_HOST",
    "EMAIL_PORT",
    "EMAIL_FROM",
    "SENTRY_DSN",
    "IVS_PLAYBACK_PRIVATE_KEY",
    "MEDIA_TOKEN_SECRET",
  ]
}
