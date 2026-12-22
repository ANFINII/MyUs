#!/bin/bash
set -euo pipefail

: "${1:?使い方: CLUSTER=<クラスター> deploy-services.sh <backend のタスク定義> <worker のタスク定義>}"
: "${2:?worker のタスク定義が無い}"

URLS=(https://api.myus.media/api/health https://api.myus.media/api/media/video)

current() {
  aws ecs describe-services --cluster "$CLUSTER" --services "$1" --query 'services[0].taskDefinition' --output text
}

update() {
  aws ecs update-service --cluster "$CLUSTER" --service backend --task-definition "$1" > /dev/null
  aws ecs update-service --cluster "$CLUSTER" --service worker --task-definition "$2" > /dev/null
  aws ecs wait services-stable --cluster "$CLUSTER" --services backend worker
}

verify() {
  [ "$(current backend)" = "$1" ] || { echo "backend が起動できず、ECS が前の版に戻した"; return 1; }
  [ "$(current worker)" = "$2" ] || { echo "worker が起動できず、ECS が前の版に戻した"; return 1; }
  for url in "${URLS[@]}"; do
    curl --fail --silent --show-error --output /dev/null --max-time 20 --retry 5 --retry-delay 5 --retry-all-errors "$url" || { echo "$url が応答しない"; return 1; }
  done
}

previous_backend=$(current backend)
previous_worker=$(current worker)

if update "$1" "$2" && verify "$1" "$2"; then
  echo "デプロイした"
  exit 0
fi

echo "::error::デプロイに失敗した。前の版に戻す"
update "$previous_backend" "$previous_worker"
exit 1
