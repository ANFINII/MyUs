#!/bin/bash
set -euo pipefail

: "${1:?使い方: run-task.sh '<コマンド>'。SQL は環境変数 SQL で渡す}"

PROFILE="${AWS_PROFILE_NAME:-myus-prod}"
REGION="${AWS_REGION:-ap-northeast-1}"
CLUSTER=myus-prod

network=$(aws ecs describe-services --profile "$PROFILE" --region "$REGION" \
  --cluster "$CLUSTER" --services backend \
  --query 'services[0].networkConfiguration' --output json)

overrides=$(jq -n --arg command "$1" --arg sql "${SQL:-}" '{containerOverrides: [{
  name: "backend",
  command: ["sh", "-c", $command],
  environment: [{name: "SQL", value: $sql}]
}]}')

task_arn=$(aws ecs run-task --profile "$PROFILE" --region "$REGION" \
  --cluster "$CLUSTER" --task-definition myus-backend-prod --launch-type FARGATE \
  --network-configuration "$network" --overrides "$overrides" \
  --query 'tasks[0].taskArn' --output text)

echo "起動した: $task_arn"
aws ecs wait tasks-stopped --profile "$PROFILE" --region "$REGION" --cluster "$CLUSTER" --tasks "$task_arn"

aws logs get-log-events --profile "$PROFILE" --region "$REGION" \
  --log-group-name /ecs/myus-prod --log-stream-name "backend/backend/${task_arn##*/}" \
  --query 'events[].message' --output text | tr '\t' '\n'

exit_code=$(aws ecs describe-tasks --profile "$PROFILE" --region "$REGION" \
  --cluster "$CLUSTER" --tasks "$task_arn" \
  --query "tasks[0].containers[?name=='backend'].exitCode | [0]" --output text)

echo "終了コード: $exit_code"
test "$exit_code" = 0
