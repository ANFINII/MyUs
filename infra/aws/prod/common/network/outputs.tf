output "vpc" {
  value = module.vpc
}

output "security_group_ids" {
  value = {
    alb      = aws_security_group.alb.id
    task     = aws_security_group.task.id
    database = aws_security_group.database.id
  }
}
