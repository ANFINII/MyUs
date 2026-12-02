###
### Amazon Q Developer in chat applications（旧 AWS Chatbot）
###

terraform {
  backend "s3" {
    bucket       = "terraform-myus-prod"
    key          = "common/chatbot/terraform.tfstate"
    region       = "ap-northeast-1"
    use_lockfile = true
    profile      = "myus-prod"
  }
  required_version = ">= 1.14.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.73.0"
    }
    awscc = {
      source  = "hashicorp/awscc"
      version = "1.111.0"
    }
  }
}

provider "aws" {
  region  = local.p.region
  profile = local.p.profile

  default_tags {
    tags = {
      Env       = local.p.env
      Product   = "common"
      ManagedBy = "terraform"
    }
  }
}

provider "awscc" {
  region  = local.p.region
  profile = local.p.profile
}

module "params" {
  source = "../.."
}
