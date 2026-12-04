data "aws_iam_policy_document" "ec2_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "api" {
  name               = "myus-api-${local.p.env}"
  assume_role_policy = data.aws_iam_policy_document.ec2_assume_role.json

  tags = {
    Name = "myus-api-${local.p.env}"
  }
}

resource "aws_iam_instance_profile" "api" {
  name = aws_iam_role.api.name
  role = aws_iam_role.api.name
}

resource "aws_iam_role_policy_attachment" "api" {
  for_each = toset([
    "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore",
    "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly",
    "arn:aws:iam::aws:policy/CloudWatchAgentServerPolicy",
  ])

  role       = aws_iam_role.api.name
  policy_arn = each.value
}

data "aws_iam_policy_document" "api" {
  statement {
    actions = [
      "ssm:GetParameter",
      "ssm:GetParameters",
      "ssm:GetParametersByPath",
    ]

    resources = [
      "arn:aws:ssm:${local.p.region}:${data.aws_caller_identity.current.account_id}:parameter${local.parameter_store_name_prefix}*",
    ]
  }

  statement {
    actions = ["s3:ListBucket"]

    resources = [
      local.media.bucket_arn,
      local.hires.bucket_arn,
      local.picture.bucket_arn,
      local.comic.bucket_arn,
    ]
  }

  statement {
    actions = [
      "s3:GetObject",
      "s3:PutObject",
      "s3:DeleteObject",
      "s3:AbortMultipartUpload",
    ]

    resources = [
      "${local.media.bucket_arn}/*",
      "${local.hires.bucket_arn}/*",
      "${local.picture.bucket_arn}/*",
      "${local.comic.bucket_arn}/*",
    ]
  }
}

resource "aws_iam_role_policy" "api" {
  name   = "myus-api-${local.p.env}"
  role   = aws_iam_role.api.id
  policy = data.aws_iam_policy_document.api.json
}

data "aws_iam_policy_document" "ecs_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "ecs_execution" {
  name               = "myus-ecs-execution-${local.p.env}"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume_role.json

  tags = {
    Name = "myus-ecs-execution-${local.p.env}"
  }
}

resource "aws_iam_role_policy_attachment" "ecs_execution" {
  role       = aws_iam_role.ecs_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

data "aws_iam_policy_document" "ecs_execution" {
  statement {
    actions   = ["ssm:GetParameters"]
    resources = values(local.secret_arns)
  }
}

resource "aws_iam_role_policy" "ecs_execution" {
  name   = "myus-ecs-execution-${local.p.env}"
  role   = aws_iam_role.ecs_execution.id
  policy = data.aws_iam_policy_document.ecs_execution.json
}

resource "aws_iam_role" "ecs_task" {
  name               = "myus-ecs-task-${local.p.env}"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume_role.json

  tags = {
    Name = "myus-ecs-task-${local.p.env}"
  }
}

resource "aws_iam_role_policy" "ecs_task" {
  name   = "myus-ecs-task-${local.p.env}"
  role   = aws_iam_role.ecs_task.id
  policy = data.aws_iam_policy_document.api.json
}
