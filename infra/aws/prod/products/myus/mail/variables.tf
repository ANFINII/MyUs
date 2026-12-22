variable "emails_for_alarm" {
  description = "バウンス・苦情を通知するメールアドレス。公開リポジトリなので terraform.tfvars（Git 管理外）か TF_VAR_emails_for_alarm で渡す"
  type        = list(string)
  sensitive   = true
}
