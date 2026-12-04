resource "aws_lb" "api" {
  name               = "myus-api-${local.p.env}"
  internal           = true
  load_balancer_type = "application"
  subnets            = values(local.vpc.app_subnet_ids)
  security_groups    = [local.security_group_ids.alb]
  idle_timeout       = 120

  tags = {
    Name = "myus-api-${local.p.env}"
  }
}

resource "aws_lb_target_group" "backend" {
  name                 = "myus-backend-${local.p.env}"
  vpc_id               = local.vpc.vpc_id
  target_type          = "ip"
  protocol             = "HTTP"
  port                 = 8000
  deregistration_delay = 30

  health_check {
    path    = "/"
    matcher = "200-499"
  }

  tags = {
    Name = "myus-backend-${local.p.env}"
  }
}

resource "aws_lb_listener" "api_http" {
  load_balancer_arn = aws_lb.api.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }
}
