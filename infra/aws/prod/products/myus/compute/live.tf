locals {
  is_live_enabled   = false
  live_worker_count = 0
}

resource "aws_s3_bucket" "live_recording" {
  bucket = "${local.p.base_name}-live-recording"

  tags = {
    Name = "${local.p.base_name}-live-recording"
  }
}

resource "aws_s3_bucket_public_access_block" "live_recording" {
  bucket = aws_s3_bucket.live_recording.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "live_recording" {
  bucket = aws_s3_bucket.live_recording.id

  rule {
    id     = "expire"
    status = "Enabled"

    filter {}

    expiration {
      days = 7
    }
  }
}

resource "aws_ivs_recording_configuration" "live" {
  name                               = "myus-live-${local.p.env}"
  recording_reconnect_window_seconds = 60

  destination_configuration {
    s3 {
      bucket_name = aws_s3_bucket.live_recording.id
    }
  }

  tags = {
    Name = "myus-live-${local.p.env}"
  }
}

resource "aws_ivs_playback_key_pair" "live" {
  name       = "myus-live-${local.p.env}"
  public_key = file("${path.module}/ivs_playback.pub")

  tags = {
    Name = "myus-live-${local.p.env}"
  }
}
