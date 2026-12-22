variable "slack" {
  description = "Slack のワークスペースとチャンネルの ID。公開リポジトリなので terraform.tfvars（Git 管理外）か TF_VAR_slack で渡す"
  type = object({
    workspace_id = string
    channel_ids = object({
      resource = string
      cost     = string
      security = string
    })
  })
  sensitive = true
}
