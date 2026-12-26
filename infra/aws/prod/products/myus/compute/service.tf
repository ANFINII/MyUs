locals {
  services = {
    backend = { desired_count = 1, is_spot = false }
    worker  = { desired_count = 1, is_spot = false }
    live    = { desired_count = local.live_worker_count, is_spot = false }
  }
}

resource "aws_ecs_service" "redis" {
  name            = "redis"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.redis.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = values(local.vpc.app_subnet_ids)
    security_groups  = [local.security_group_ids.task]
    assign_public_ip = false
  }

  service_connect_configuration {
    enabled = true

    service {
      port_name = "redis"

      client_alias {
        dns_name = "redis"
        port     = 6379
      }
    }
  }

  tags = {
    Name = "redis"
  }
}

resource "aws_ecs_service" "app" {
  for_each = local.services

  name            = each.key
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.app[each.key].arn
  desired_count   = each.value.desired_count
  launch_type     = each.value.is_spot ? null : "FARGATE"

  force_new_deployment = each.value.is_spot

  dynamic "capacity_provider_strategy" {
    for_each = each.value.is_spot ? [1] : []

    content {
      capacity_provider = "FARGATE_SPOT"
      weight            = 1
    }
  }

  enable_execute_command = each.key == "backend"

  network_configuration {
    subnets          = values(local.vpc.app_subnet_ids)
    security_groups  = [local.security_group_ids.task]
    assign_public_ip = false
  }

  service_connect_configuration {
    enabled = true
  }

  dynamic "load_balancer" {
    for_each = each.key == "backend" ? [1] : []

    content {
      target_group_arn = aws_lb_target_group.backend.arn
      container_name   = "backend"
      container_port   = 8000
    }
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  lifecycle {
    ignore_changes = [task_definition]
  }

  depends_on = [aws_ecs_service.redis, aws_lb_listener.api_http]

  tags = {
    Name = each.key
  }
}
