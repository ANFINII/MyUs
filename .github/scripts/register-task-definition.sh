#!/bin/bash
set -euo pipefail

: "${1:?使い方: IMAGE=<イメージ> register-task-definition.sh <名前>}"

aws ecs describe-task-definition --task-definition "myus-$1-prod" --query taskDefinition --output json \
  | jq --arg image "$IMAGE" '
      .containerDefinitions[0].image = $image
      | {family, taskRoleArn, executionRoleArn, networkMode, containerDefinitions, requiresCompatibilities, cpu, memory, runtimePlatform, ephemeralStorage}
      | with_entries(select(.value != null))
    ' > "$RUNNER_TEMP/$1.json"

aws ecs register-task-definition --cli-input-json "file://$RUNNER_TEMP/$1.json" --query taskDefinition.taskDefinitionArn --output text
