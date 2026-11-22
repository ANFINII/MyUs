resource "aws_s3_bucket" "picture" {
  bucket = "${local.p.base_name}-picture"

  tags = {
    Name = "${local.p.base_name}-picture"
  }
}

resource "aws_s3_bucket_public_access_block" "picture" {
  bucket = aws_s3_bucket.picture.id

  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "picture" {
  bucket = aws_s3_bucket.picture.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }

  depends_on = [aws_s3_bucket_public_access_block.picture]
}

resource "aws_s3_bucket_versioning" "picture" {
  bucket = aws_s3_bucket.picture.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "picture" {
  bucket = aws_s3_bucket.picture.id

  rule {
    id     = "abort-incomplete-multipart-upload"
    status = "Enabled"

    filter {}

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }

  rule {
    id     = "expire-noncurrent-versions"
    status = "Enabled"

    filter {}

    noncurrent_version_expiration {
      noncurrent_days = 30
    }
  }

  depends_on = [aws_s3_bucket_versioning.picture]
}

resource "aws_s3_bucket_policy" "picture" {
  bucket = aws_s3_bucket.picture.id
  policy = data.aws_iam_policy_document.picture.json

  depends_on = [aws_s3_bucket_public_access_block.picture]
}

data "aws_iam_policy_document" "picture" {
  statement {
    sid     = "TLSOnly"
    effect  = "Deny"
    actions = ["s3:*"]

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    resources = [
      aws_s3_bucket.picture.arn,
      "${aws_s3_bucket.picture.arn}/*",
    ]

    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }
}
