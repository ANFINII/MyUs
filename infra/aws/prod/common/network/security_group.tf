###
# api: CloudFront からの HTTP だけを受ける
###
data "aws_ec2_managed_prefix_list" "cloudfront_origin_facing" {
  name = "com.amazonaws.global.cloudfront.origin-facing"
}

resource "aws_security_group" "api" {
  name        = "api-${local.p.env}"
  description = "Security Group for API"
  vpc_id      = local.vpc.vpc_id

  tags = {
    Name = "api-${local.p.env}"
  }
}

resource "aws_vpc_security_group_ingress_rule" "api_from_cloudfront_http" {
  security_group_id = aws_security_group.api.id
  prefix_list_id    = data.aws_ec2_managed_prefix_list.cloudfront_origin_facing.id
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

resource "aws_vpc_security_group_egress_rule" "api_to_all" {
  security_group_id = aws_security_group.api.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

###
# alb: CloudFront からの HTTP だけを受け、task に送る
###
resource "aws_security_group" "alb" {
  name        = "alb-${local.p.env}"
  description = "Security Group for ALB"
  vpc_id      = local.vpc.vpc_id

  tags = {
    Name = "alb-${local.p.env}"
  }
}

resource "aws_vpc_security_group_ingress_rule" "alb_from_cloudfront_http" {
  security_group_id = aws_security_group.alb.id
  prefix_list_id    = data.aws_ec2_managed_prefix_list.cloudfront_origin_facing.id
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

resource "aws_vpc_security_group_egress_rule" "alb_to_task_http" {
  security_group_id            = aws_security_group.alb.id
  referenced_security_group_id = aws_security_group.task.id
  ip_protocol                  = "tcp"
  from_port                    = 8000
  to_port                      = 8000
}

###
# task: ECS のタスク。alb からの HTTP と、タスクどうしの Redis を受ける
###
resource "aws_security_group" "task" {
  name        = "task-${local.p.env}"
  description = "Security Group for ECS Task"
  vpc_id      = local.vpc.vpc_id

  tags = {
    Name = "task-${local.p.env}"
  }
}

resource "aws_vpc_security_group_ingress_rule" "task_from_alb_http" {
  security_group_id            = aws_security_group.task.id
  referenced_security_group_id = aws_security_group.alb.id
  ip_protocol                  = "tcp"
  from_port                    = 8000
  to_port                      = 8000
}

resource "aws_vpc_security_group_ingress_rule" "task_from_task_redis" {
  security_group_id            = aws_security_group.task.id
  referenced_security_group_id = aws_security_group.task.id
  ip_protocol                  = "tcp"
  from_port                    = 6379
  to_port                      = 6379
}

resource "aws_vpc_security_group_egress_rule" "task_to_all" {
  security_group_id = aws_security_group.task.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

###
# database: api と task からの MySQL だけを受ける
###
resource "aws_security_group" "database" {
  name        = "database-${local.p.env}"
  description = "Security Group for Database"
  vpc_id      = local.vpc.vpc_id

  tags = {
    Name = "database-${local.p.env}"
  }
}

resource "aws_vpc_security_group_ingress_rule" "database_from_api_mysql" {
  security_group_id            = aws_security_group.database.id
  referenced_security_group_id = aws_security_group.api.id
  ip_protocol                  = "tcp"
  from_port                    = 3306
  to_port                      = 3306
}

resource "aws_vpc_security_group_ingress_rule" "database_from_task_mysql" {
  security_group_id            = aws_security_group.database.id
  referenced_security_group_id = aws_security_group.task.id
  ip_protocol                  = "tcp"
  from_port                    = 3306
  to_port                      = 3306
}

###
# nat: VPC の中からの通信だけを受けて外に出す
###
resource "aws_security_group" "nat" {
  name        = "nat-${local.p.env}"
  description = "Security Group for NAT"
  vpc_id      = local.vpc.vpc_id

  tags = {
    Name = "nat-${local.p.env}"
  }
}

resource "aws_vpc_security_group_ingress_rule" "nat_from_vpc" {
  security_group_id = aws_security_group.nat.id
  cidr_ipv4         = local.vpc.cidr_block
  ip_protocol       = "-1"
}

resource "aws_vpc_security_group_egress_rule" "nat_to_all" {
  security_group_id = aws_security_group.nat.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}
