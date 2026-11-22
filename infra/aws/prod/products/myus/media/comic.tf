resource "aws_s3_bucket" "comic" {
  bucket = "${local.p.base_name}-comic"

  tags = {
    Name = "${local.p.base_name}-comic"
  }
}

resource "aws_s3_bucket_public_access_block" "comic" {
  bucket = aws_s3_bucket.comic.id

  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "comic" {
  bucket = aws_s3_bucket.comic.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }

  depends_on = [aws_s3_bucket_public_access_block.comic]
}

resource "aws_s3_bucket_versioning" "comic" {
  bucket = aws_s3_bucket.comic.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "comic" {
  bucket = aws_s3_bucket.comic.id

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

  depends_on = [aws_s3_bucket_versioning.comic]
}

resource "aws_s3_bucket_policy" "comic" {
  bucket = aws_s3_bucket.comic.id
  policy = data.aws_iam_policy_document.comic.json

  depends_on = [aws_s3_bucket_public_access_block.comic]
}

data "aws_iam_policy_document" "comic" {
  statement {
    sid     = "TLSOnly"
    effect  = "Deny"
    actions = ["s3:*"]

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    resources = [
      aws_s3_bucket.comic.arn,
      "${aws_s3_bucket.comic.arn}/*",
    ]

    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }
}
