module "private" {
  for_each = toset(["hires", "picture", "comic"])
  source   = "../../../../modules/s3-private"

  bucket_name   = "${local.p.base_name}-${each.key}"
  expire_prefix = each.key == "comic" ? "" : "download/"
}
