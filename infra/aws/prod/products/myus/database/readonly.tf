ephemeral "random_password" "mysql_readonly" {
  length  = 32
  special = false
}

resource "aws_ssm_parameter" "mysql_readonly_password" {
  name             = "/myus/${local.p.env}/readonly/MYSQL_PASSWORD"
  type             = "SecureString"
  key_id           = "alias/aws/ssm"
  value_wo         = ephemeral.random_password.mysql_readonly.result
  value_wo_version = 1

  tags = {
    Name = "/myus/${local.p.env}/readonly/MYSQL_PASSWORD"
  }
}
