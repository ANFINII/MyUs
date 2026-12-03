#!/bin/bash
set -euo pipefail

: "${AWS_REGION:?}" "${PARAMETER_PATH:?}" "${IMAGE:?}"

cd /opt/myus
umask 077

aws ssm get-parameters-by-path \
  --region "$AWS_REGION" \
  --path "$PARAMETER_PATH" \
  --with-decryption \
  --query 'Parameters[].[Name,Value]' \
  --output text \
  | sed "s|^${PARAMETER_PATH}||; s|\t|=|" > django.env.new

if grep -q '=FIXME$' django.env.new; then
  echo "FIXME のままのパラメータがある:" >&2
  grep '=FIXME$' django.env.new | cut -d= -f1 >&2
  rm -f django.env.new
  exit 1
fi
mv django.env.new django.env

aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "${IMAGE%%/*}"

printf 'IMAGE=%s\n' "$IMAGE" > .env

export IMAGE
docker compose pull
docker compose up -d --remove-orphans
docker image prune -f

cat > /etc/systemd/system/myus-notify-chat-expiring.service <<'UNIT'
[Unit]
Description=Notify buyers whose paid chat access expires soon, and notify and apply subscription price changes
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
WorkingDirectory=/opt/myus
ExecStart=/usr/bin/docker compose run --rm notifier
UNIT

cat > /etc/systemd/system/myus-notify-chat-expiring.timer <<'UNIT'
[Unit]
Description=Run myus-notify-chat-expiring twice a day

[Timer]
OnCalendar=*-*-* 09,21:00:00 Asia/Tokyo
Persistent=true

[Install]
WantedBy=timers.target
UNIT

systemctl daemon-reload
systemctl enable --now myus-notify-chat-expiring.timer
