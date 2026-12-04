#!/bin/bash
set -euo pipefail

PROFILE="${AWS_PROFILE_NAME:-myus-prod}"
REGION="${AWS_REGION:-ap-northeast-1}"
LOCAL_PORT="${LOCAL_PORT:-13306}"

task_arn=$(aws ecs list-tasks --profile "$PROFILE" --region "$REGION" \
  --cluster myus-prod --service-name backend --desired-status RUNNING \
  --query 'taskArns[0]' --output text)

runtime_id=$(aws ecs describe-tasks --profile "$PROFILE" --region "$REGION" \
  --cluster myus-prod --tasks "$task_arn" \
  --query "tasks[0].containers[?name=='backend'].runtimeId | [0]" --output text)

host=$(aws rds describe-db-instances --profile "$PROFILE" --region "$REGION" \
  --db-instance-identifier myus-prod \
  --query 'DBInstances[0].Endpoint.Address' --output text)

exec aws ssm start-session --profile "$PROFILE" --region "$REGION" \
  --target "ecs:myus-prod_${task_arn##*/}_${runtime_id}" \
  --document-name AWS-StartPortForwardingSessionToRemoteHost \
  --parameters "{\"host\":[\"$host\"],\"portNumber\":[\"3306\"],\"localPortNumber\":[\"$LOCAL_PORT\"]}"
