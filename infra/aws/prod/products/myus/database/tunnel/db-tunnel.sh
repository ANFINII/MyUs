#!/bin/bash
set -euo pipefail

PROFILE="${AWS_PROFILE_NAME:-myus-prod}"
REGION="${AWS_REGION:-ap-northeast-1}"
LOCAL_PORT="${LOCAL_PORT:-13306}"

instance_id=$(aws ec2 describe-instances --profile "$PROFILE" --region "$REGION" \
  --filters Name=tag:Name,Values=myus-api-prod Name=instance-state-name,Values=running \
  --query 'Reservations[0].Instances[0].InstanceId' --output text)

host=$(aws rds describe-db-instances --profile "$PROFILE" --region "$REGION" \
  --db-instance-identifier myus-prod \
  --query 'DBInstances[0].Endpoint.Address' --output text)

exec aws ssm start-session --profile "$PROFILE" --region "$REGION" \
  --target "$instance_id" \
  --document-name AWS-StartPortForwardingSessionToRemoteHost \
  --parameters "{\"host\":[\"$host\"],\"portNumber\":[\"3306\"],\"localPortNumber\":[\"$LOCAL_PORT\"]}"
