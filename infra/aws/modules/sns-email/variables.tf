variable "name" {
  type = string
}

variable "emails" {
  description = "トピックの通知を届けるメールアドレス"
  type        = list(string)
  sensitive   = true
}
