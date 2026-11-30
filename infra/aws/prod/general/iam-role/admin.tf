###
### 手元から管理者として入るロール。IAM ユーザー terraform から、MFA を使ったときだけ入れる
###
locals {
  admin_users = ["terraform"]
}

data "aws_iam_policy_document" "admin_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "AWS"
      identifiers = [for u in local.admin_users : "arn:aws:iam::${data.aws_caller_identity.current.account_id}:user/${u}"]
    }

    condition {
      test     = "Bool"
      variable = "aws:MultiFactorAuthPresent"
      values   = ["true"]
    }
  }
}

resource "aws_iam_role" "admin" {
  name                 = "${local.p.base_name}-admin"
  assume_role_policy   = data.aws_iam_policy_document.admin_assume.json
  max_session_duration = 43200
}

resource "aws_iam_role_policy_attachment" "admin" {
  role       = aws_iam_role.admin.name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
}

data "aws_iam_policy_document" "admin_user" {
  statement {
    sid       = "AssumeAdmin"
    actions   = ["sts:AssumeRole"]
    resources = [aws_iam_role.admin.arn]
  }

  statement {
    sid = "ManageOwnMfa"
    actions = [
      "iam:ListMFADevices",
      "iam:CreateVirtualMFADevice",
      "iam:EnableMFADevice",
      "iam:ResyncMFADevice",
    ]
    resources = [
      "arn:aws:iam::${data.aws_caller_identity.current.account_id}:user/$${aws:username}",
      "arn:aws:iam::${data.aws_caller_identity.current.account_id}:mfa/*",
    ]
  }
}

resource "aws_iam_user_policy" "admin_user" {
  for_each = toset(local.admin_users)

  name   = "assume-admin"
  user   = each.value
  policy = data.aws_iam_policy_document.admin_user.json
}
