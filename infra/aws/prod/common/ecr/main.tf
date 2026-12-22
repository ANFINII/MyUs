module "ecr" {
  source = "../../../modules/ecr"

  repositories = [
    "myus-backend",
  ]
}
