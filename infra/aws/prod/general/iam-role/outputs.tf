output "github_actions_role_arns" {
  value = module.github_actions.role_arns
}

output "admin_role_arn" {
  value = aws_iam_role.admin.arn
}
