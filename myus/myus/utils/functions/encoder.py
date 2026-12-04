import boto3
from botocore.exceptions import BotoCoreError, ClientError
from django.conf import settings
from ..common.logger import log


def start_encoder() -> None:
    if settings.ECS_CLUSTER == "":
        return

    try:
        client = boto3.client("ecs", region_name=settings.ECS_REGION)
        tasks = client.list_tasks(cluster=settings.ECS_CLUSTER, family=settings.ECS_ENCODER_TASK, desiredStatus="RUNNING")["taskArns"]
        if len(tasks) > 0:
            return

        client.run_task(
            cluster=settings.ECS_CLUSTER,
            taskDefinition=settings.ECS_ENCODER_TASK,
            launchType="FARGATE",
            networkConfiguration={"awsvpcConfiguration": {"subnets": settings.ECS_SUBNETS, "securityGroups": [settings.ECS_SECURITY_GROUP]}},
        )
    except (BotoCoreError, ClientError) as e:
        log.error("start encoder failed", error=str(e))
