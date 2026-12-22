variable "params" {
  description = "params module の params"
  type = object({
    base_name = string
    region    = string
    profile   = string
  })
}

variable "stack" {
  description = "outputs を読むスタックのパス。stacks.txt の書き方にする"
  type        = string
}
