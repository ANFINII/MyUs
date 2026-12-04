output "vpc" {
  value = module.vpc
}

output "security_group_ids" {
  value = {
    api      = aws_security_group.api.id
    alb      = aws_security_group.alb.id
    task     = aws_security_group.task.id
    database = aws_security_group.database.id
  }
}
