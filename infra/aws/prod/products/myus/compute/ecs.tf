data "aws_ecs_service" "backend" {
  cluster_arn  = "myus-${local.p.env}"
  service_name = "backend"
}

data "aws_ecs_container_definition" "backend" {
  task_definition = data.aws_ecs_service.backend.task_definition
  container_name  = "backend"
}

resource "aws_ecs_cluster" "main" {
  name = "myus-${local.p.env}"

  service_connect_defaults {
    namespace = aws_service_discovery_http_namespace.main.arn
  }

  tags = {
    Name = "myus-${local.p.env}"
  }
}

resource "aws_ecs_cluster_capacity_providers" "main" {
  cluster_name       = aws_ecs_cluster.main.name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]
}

resource "aws_service_discovery_http_namespace" "main" {
  name = "myus-${local.p.env}"

  tags = {
    Name = "myus-${local.p.env}"
  }
}

resource "aws_cloudwatch_log_group" "ecs" {
  name              = "/ecs/myus-${local.p.env}"
  retention_in_days = 30

  tags = {
    Name = "/ecs/myus-${local.p.env}"
  }
}

locals {
  secret_arns = merge(
    { for k, v in aws_ssm_parameter.api : k => v.arn },
    { for name, v in local.ssm_secret_parameters : trimprefix(name, local.parameter_store_name_prefix) => v.arn },
    { MYSQL_PASSWORD = local.mysql.password_parameter_arn },
  )

  app_container = {
    image     = data.aws_ecs_container_definition.backend.image
    essential = true

    environment = [
      { name = "DJANGO_SETTINGS_MODULE", value = "config.settings.prod" },
      { name = "DEBUG", value = "False" },
      { name = "MYSQL_ENGINE", value = "django.db.backends.mysql" },
      { name = "REDIS_HOST", value = "redis" },
      { name = "REDIS_PORT", value = "6379" },
      { name = "ECS_CLUSTER", value = "myus-${local.p.env}" },
      { name = "ECS_ENCODER_TASK", value = "myus-encoder-${local.p.env}" },
      { name = "ECS_SUBNETS", value = join(",", values(local.vpc.app_subnet_ids)) },
      { name = "ECS_SECURITY_GROUP", value = local.security_group_ids.task },
    ]

    secrets = [for k, arn in local.secret_arns : { name = k, valueFrom = arn }]
  }

  tasks = {
    backend = {
      cpu     = 512
      memory  = 1024
      storage = 21
      command = ["uvicorn", "config.asgi:application", "--host", "0.0.0.0", "--port", "8000", "--timeout-keep-alive", "130", "--no-access-log"]
      ports   = [{ name = "backend", containerPort = 8000, protocol = "tcp" }]
    }
    worker = {
      cpu     = 256
      memory  = 512
      storage = 21
      command = ["python", "manage.py", "process_payment_events"]
      ports   = []
    }
    live = {
      cpu     = 256
      memory  = 512
      storage = 21
      command = ["python", "manage.py", "watch_lives"]
      ports   = []
    }
    encoder = {
      cpu     = 4096
      memory  = 8192
      storage = 100
      command = ["python", "manage.py", "encode_videos", "--exit-idle"]
      ports   = []
    }
    notifier = {
      cpu     = 256
      memory  = 512
      storage = 21
      command = ["sh", "-c", "python manage.py notify_chat_expiring --once; python manage.py notify_price_changes --once; python manage.py apply_price_changes --once; python manage.py cancel_banned_contracts --once; python manage.py transfer_ad_shares --once"]
      ports   = []
    }
  }
}

resource "aws_ecs_task_definition" "app" {
  for_each = local.tasks

  family                   = "myus-${each.key}-${local.p.env}"
  track_latest             = true
  skip_destroy             = true
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = each.value.cpu
  memory                   = each.value.memory
  execution_role_arn       = aws_iam_role.ecs_execution.arn
  task_role_arn            = aws_iam_role.ecs_task.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "ARM64"
  }

  ephemeral_storage {
    size_in_gib = each.value.storage
  }

  container_definitions = jsonencode([merge(local.app_container, {
    name         = each.key
    command      = each.value.command
    portMappings = each.value.ports

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.ecs.name
        awslogs-region        = local.p.region
        awslogs-stream-prefix = each.key
      }
    }
  })])

  tags = {
    Name = "myus-${each.key}-${local.p.env}"
  }

  lifecycle {
    ignore_changes = [tags, tags_all]
  }
}

resource "aws_ecs_task_definition" "redis" {
  family                   = "myus-redis-${local.p.env}"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 256
  memory                   = 512
  execution_role_arn       = aws_iam_role.ecs_execution.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "ARM64"
  }

  container_definitions = jsonencode([{
    name      = "redis"
    image     = "redis:8-alpine"
    essential = true
    command   = ["sh", "-c", "redis-server --requirepass \"$REDIS_PASSWORD\""]

    portMappings = [{ name = "redis", containerPort = 6379, protocol = "tcp" }]
    secrets      = [{ name = "REDIS_PASSWORD", valueFrom = local.secret_arns.REDIS_PASSWORD }]

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.ecs.name
        awslogs-region        = local.p.region
        awslogs-stream-prefix = "redis"
      }
    }
  }])

  tags = {
    Name = "myus-redis-${local.p.env}"
  }
}
