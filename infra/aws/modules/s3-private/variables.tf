variable "bucket_name" {
  description = "作成する S3 バケットの名前"
  type        = string
}

variable "expire_prefix" {
  description = "1日で消すオブジェクトの接頭辞。使わないときは空にする"
  type        = string
  default     = ""
}
