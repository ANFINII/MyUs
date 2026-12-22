data "terraform_remote_state" "main" {
  backend = "s3"

  config = {
    bucket  = "terraform-${var.params.base_name}"
    key     = "${var.stack}/terraform.tfstate"
    region  = var.params.region
    profile = var.params.profile
  }
}
