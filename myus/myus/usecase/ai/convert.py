import json
import re
from typing import Any
from myus.domain.payment.plan import get_plan
from myus.domain.user.data import UserCustomAiData
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, Result, ValidationError
from myus.utils.enum.analytics import AnalyticsCompareMetric
from myus.utils.enum.ai import AiProvider
from myus.utils.functions.common import html_text
from myus.utils.functions.crypto import decrypt_secret
from ..analytics.dto import AnalyticsCompareWorkDTO, AnalyticsDTO, AnalyticsMediaDTO
from ..user.convert import get_ai_repository
from ..user.core import get_user_data


@Result.shield_exception()
def get_ai_data(user_id: int, provider: AiProvider | None) -> Result[UserCustomAiData, NotFoundError | ForbiddenError | FatalError]:
    user_ret = get_user_data(user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        return Result.err(NotFoundError("error.userNotFound"))

    plan = get_plan(user.user_plan.plan)
    if plan is None or not plan.is_ai:
        log.info("plan required", user_id=user_id)
        return Result.err(ForbiddenError("error.aiPlanRequired"))

    target = provider or user.custom.ai_provider
    ai = next((a for a in user.custom.ais if a.provider == target), None)
    if ai is None or ai.encrypted_key == "":
        return Result.err(ForbiddenError("error.aiNotConnected"))

    return Result.ok(ai)


@Result.shield_exception()
def get_ai_text_data(user_id: int, ai: UserCustomAiData, system: str, prompt: str) -> Result[str, ValidationError | FatalError]:
    ret = get_ai_repository(ai.provider).generate(decrypt_secret(ai.encrypted_key), system, prompt)
    if ret.is_err:
        log.warning("generate failed", user_id=user_id, provider=ai.provider)
        return Result.err(ValidationError("error.aiFailed"))

    text = ret.ok_value
    return Result.ok(text)


def convert_analytics_prompt(obj: AnalyticsDTO) -> str:
    age_labels = ["17歳まで", "18〜24歳", "25〜34歳", "35〜44歳", "45〜54歳", "55歳から"]
    lines = [f"期間: {obj.counted_from} から {obj.counted_to}（前の期間と同じ日数で比べる）", "", "指標（この期間の合計 / 前の期間の合計）:"]
    lines += [f"- {s.metric.value}: {sum(s.counts)} / {sum(s.previous_counts)}" for s in obj.series]
    lines += [f"- ユーザーページの閲覧: {sum(obj.userpage.counts)} / {sum(obj.userpage.previous_counts)}", "", "視聴者の層（この期間 / 前の期間）:"]
    lines += [
        f"- 1日だけ見に来た: {obj.viewer_layer.once} / {obj.previous_viewer_layer.once}",
        f"- ときどき見に来る: {obj.viewer_layer.occasional} / {obj.previous_viewer_layer.occasional}",
        f"- よく見に来る: {obj.viewer_layer.frequent} / {obj.previous_viewer_layer.frequent}",
        "",
        "視聴者の年齢層（この期間 / 前の期間）:",
    ]
    lines += [f"- {label}: {count} / {previous}" for label, count, previous in zip(age_labels, obj.viewer_age, obj.previous_viewer_age)]
    lines += [
        "",
        "閲覧の流入元:",
    ]
    lines += [f"- {s.source.value}: {s.count}" for s in obj.sources]
    if sum(obj.view_hours) > 0:
        lines += ["", f"時間帯ごとの閲覧（0時から23時、日本時間）: {obj.view_hours}"]

    lines += ["", "閲覧の多い作品:"]
    lines += [f"- {w.title}（{w.media_type.value}）: この期間 {w.period_view_count}・全体 {w.view_count}" for w in obj.works]
    if len(obj.sales) > 0:
        lines += ["", "よく売れた作品（円）:"]
        lines += [f"- {s.title}（{s.media_type.value}）: {s.sale_count}件・{s.amount}" for s in obj.sales]

    lines += ["", "この期間に投稿した作品:"]
    lines += [f"- {p.title}（{p.media_type.value}）: {p.published_at.date()}" for p in obj.posts]
    if obj.earning is not None:
        lines += ["", f"収益（{obj.earning.currency.value}）: {sum(obj.earning.counts)} / {sum(obj.earning.previous_counts)}"]

    return "\n".join(lines)


def convert_media_analytics_prompt(obj: AnalyticsMediaDTO) -> str:
    lines = [f"作品: {obj.title}（{obj.media_type.value}）", f"投稿日: {obj.published_at.date()}", f"全体の閲覧: {obj.view_count}・いいね: {obj.like_count}", f"期間: {obj.counted_from} から {obj.counted_to}（前の期間と同じ日数で比べる）", "", "指標（この期間の合計 / 前の期間の合計）:"]
    lines += [f"- {s.metric.value}: {sum(s.counts)} / {sum(s.previous_counts)}" for s in obj.series]
    lines += ["", "閲覧の流入元:"]
    lines += [f"- {s.source.value}: {s.count}" for s in obj.sources]
    lines += ["", f"見られた位置の分布（先頭から終わりまで）: {obj.retention}", f"投稿者の同じ種類の作品の平均: {obj.average_retention}"]
    return "\n".join(lines)


def convert_compare_prompt(works: list[AnalyticsCompareWorkDTO], metric: AnalyticsCompareMetric) -> str:
    unit = "（秒）" if metric == AnalyticsCompareMetric.WATCH else ""
    lines = [f"比べる指標: {metric.value}{unit}", "最近の作品の、投稿してからの日数ごとの累計:"]
    for w in works:
        totals = [sum(w.counts[: days]) for days in (1, 7, 28) if len(w.counts) >= days]
        lines.append(f"- {w.title}（{w.media_type.value}）: 投稿日 {w.published_at.date()}・1日後・7日後・28日後の順に {totals}")

    return "\n".join(lines)


def convert_ai_json(text: str) -> dict[str, Any] | None:
    body = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    try:
        obj = json.loads(body)
    except json.JSONDecodeError:
        log.warning("json decode failed")
        return None

    if not isinstance(obj, dict):
        return None

    return obj


def convert_design_palette(color: str) -> list[str]:
    hex_match = re.fullmatch(r"#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})", color)
    if hex_match:
        r, g, b = (int(v, 16) for v in hex_match.groups())
    else:
        r, g, b = (int(v) for v in re.findall(r"\d+", color)[:3])

    def mix(ratio: float) -> str:
        return f"rgb({round(r + (255 - r) * ratio)}, {round(g + (255 - g) * ratio)}, {round(b + (255 - b) * ratio)})"

    return [f"rgb({r}, {g}, {b})", mix(0.5), mix(0.85), "rgb(35, 40, 60)", "rgb(150, 155, 175)"]


def convert_blog_text(html: str) -> str:
    text = html_text(re.sub(r"</(?:h[1-5]|blockquote|pre)>|<hr\s*/?>", "\n", html))
    return re.sub(r"\n{2,}", "\n", text).strip()


def convert_ai_note(instruction: str) -> list[str]:
    return ["", f"<note>{instruction}</note>"] if instruction else []


def mask_blog_html(html: str) -> tuple[str, dict[str, str]]:
    table: dict[str, str] = {}

    def put(value: str, prefix: str) -> str:
        for token, v in table.items():
            if v == value and token.startswith(f"@{prefix}"):
                return token

        token = f"@{prefix}{len(table) + 1}"
        table[token] = value
        return token

    def mask_url(m: re.Match[str]) -> str:
        return m.group(0) if m.group(2) == "" else f'{m.group(1)}="{put(m.group(2), "url")}"'

    def mask_code(m: re.Match[str]) -> str:
        return m.group(0) if m.group(2) == "" else f"{m.group(1)}{put(m.group(2), 'code')}</pre>"

    masked = re.sub(r'\b(src|href)="([^"]*)"', mask_url, html)
    masked = re.sub(r"(<pre\b[^>]*>)(.*?)</pre>", mask_code, masked, flags=re.S)
    return masked, table


def unmask_blog_html(html: str, table: dict[str, str]) -> str | None:
    if not set(table) <= set(re.findall(r"@(?:url|code)\d+", html)):
        log.warning("mask lost")
        return None

    return re.sub(r"@(?:url|code)\d+", lambda m: table.get(m.group(0), m.group(0)), html)


def convert_ai_blog(raw: str, table: dict[str, str]) -> tuple[str, list[str]] | None:
    obj = convert_ai_json(raw)
    if obj is None or not isinstance(obj.get("html"), str) or obj["html"] == "" or not isinstance(obj.get("changes"), list):
        return None

    html = unmask_blog_html(obj["html"], table)
    if html is None:
        return None

    return html, [c for c in obj["changes"] if isinstance(c, str)]


def cut_text(text: str, limit: int) -> str:
    return text if len(text) <= limit else f"{text[:limit]}…"
