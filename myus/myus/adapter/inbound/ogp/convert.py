import json
from html import escape
from django.conf import settings
from myus.usecase.ogp.dto import OgpDTO


def ogp_json_ld(data: OgpDTO, image: str) -> str:
    ld: dict[str, object] = {"@context": "https://schema.org", "@type": data.schema, "name": data.title, "description": data.description, "url": data.url, "image": image}
    if data.schema == "ProfilePage":
        ld["mainEntity"] = {"@type": "Person", "name": data.author, "image": image}
    else:
        ld["author"] = {"@type": "Person", "name": data.author}
        ld["isAccessibleForFree"] = data.is_free
        if data.published_at is not None:
            ld["uploadDate" if data.schema in ("VideoObject", "AudioObject") else "datePublished"] = data.published_at.isoformat()
        if data.schema == "VideoObject" or data.schema == "AudioObject":
            ld["thumbnailUrl"] = image
        if len(data.body) > 0:
            ld["articleBody"] = data.body
    return json.dumps(ld, ensure_ascii=False).replace("<", "\\u003c")


def ogp_html(data: OgpDTO) -> str:
    page_title = escape(" | ".join(part for part in (data.title, data.name, "MyUs") if len(part) > 0))
    desc = escape(data.description)
    page_url = escape(data.url)
    image = data.image if len(data.image) > 0 else f"{settings.FRONTEND_URL}/image/ogp.png"
    body = f"<article><h1>{escape(data.title)}</h1><p>{escape(data.body)}</p></article>" if len(data.body) > 0 else ""
    return f"""<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>{page_title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{page_url}">
<meta property="og:title" content="{page_title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="{escape(data.type)}">
<meta property="og:url" content="{page_url}">
<meta property="og:site_name" content="MyUs">
<meta property="og:locale" content="ja_JP">
<meta property="og:image" content="{escape(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="{escape(data.card)}">
<script type="application/ld+json">{ogp_json_ld(data, image)}</script>
</head>
<body>{body}</body>
</html>
"""
