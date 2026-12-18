locals {
  # params module variables
  p = module.params.params

  name             = "myus-${local.p.env}"
  mail_from_domain = "mail.${local.p.domain}"
}

variable "emails_for_alarm" {
  description = "バウンス・苦情を通知するメールアドレス。公開リポジトリなので terraform.tfvars（Git 管理外）か TF_VAR_emails_for_alarm で渡す"
  type        = list(string)
  sensitive   = true
}
