from typing import assert_never
from ninja import File, Form, Query, Router, UploadedFile
from django.http import HttpRequest
from myus.usecase.ai.core import ask_blog_design_ai, ask_blog_format_ai, ask_blog_proofread_ai, ask_blog_title_ai, ask_blog_write_ai
from myus.usecase.media.main.blog.core import get_blogs_me, get_blog_me, update_blog, delete_blogs, create_blog, get_blogs, get_blog_detail
from myus.usecase.media.main.blog.dto import BlogCreateDTO, BlogUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from .convert import convert_blogs
from .schema import BlogAiDesignIn, BlogAiDesignOut, BlogAiEditOut, BlogAiFormatIn, BlogAiFormatOut, BlogAiProofreadIn, BlogAiWriteIn, BlogAiWriteOut, BlogAiProofreadOut, BlogAiTitleIn, BlogAiTitleOut, BlogCreateIn, BlogListOut, BlogDetailOut, BlogDetailsOut, BlogUpdateIn, BlogOut
from ..schema import MediaCreateOut, MediaSeriesOut
from ...convert import convert_media_filter
from ...interaction.comment.convert import convert_comments
from ...metadata.category.convert import convert_category
from ...metadata.hashtag.convert import convert_hashtags
from ....auth.router import auth_check
from ....channel.convert import convert_channel
from ....common.schema import BulkDeleteIn, ErrorOut, SearchIn, SuccessOut
from ....payment.convert import convert_product
from ....user.convert import convert_media_user


class BlogAPI:
    """BlogAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: BlogCreateIn = Form(...), thumbnail: UploadedFile = File(...)):
        log.info("request", input=input, thumbnail=thumbnail)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = BlogCreateDTO(**input.model_dump())
        obj_ret = create_blog(user_id=user_id, input=dto, thumbnail=thumbnail)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = MediaCreateOut(ulid=obj.ulid)
        return 200, data

    @staticmethod
    @router.get("/me", response={200: BlogListOut, 400: ErrorOut, 500: ErrorOut})
    def list_me(request: HttpRequest, input: Query[SearchIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        objs_ret = get_blogs_me(user_id, input.search, input.channel, input.category, input.is_limited, input.is_published, input.column, input.is_asc, input.limit, input.offset)
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = objs_ret.ok_value
        return 200, BlogListOut(total=total, items=convert_blogs(objs, is_owner=True))

    @staticmethod
    @router.get("/me/{ulid}", response={200: BlogOut, 400: ErrorOut, 500: ErrorOut})
    def get_me(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        obj_ret = get_blog_me(user_id, ulid)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj, product = obj_ret.ok_value
        blog_out = convert_blogs([obj], is_owner=True)[0]
        return 200, blog_out.model_copy(update={"paid_text": obj.paid_text, "product": convert_product(product)})

    @staticmethod
    @router.get("", response={200: BlogListOut, 500: ErrorOut})
    def list(request: HttpRequest, input: Query[SearchIn]):
        log.info("request", input=input)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        objs_ret = get_blogs(user_id=user_id, search=input.search, sort=input.sort, limit=input.limit, offset=input.offset, input=convert_media_filter(input, user_id))
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = objs_ret.ok_value
        data = BlogListOut(total=total, items=convert_blogs(objs))
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: BlogDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        detail_ret = get_blog_detail(user_id=user_id, ulid=ulid, is_published=True)
        if detail_ret.is_err:
            message = detail_ret.err_value.message
            match detail_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(detail_ret.err_value)

        obj = detail_ret.ok_value

        list_ret = get_blogs(id=obj.id, search=search)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_blogs(media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = BlogDetailsOut(
            detail=BlogDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                richtext=obj.richtext,
                paid_text=obj.paid_text,
                paid_text_count=obj.paid_text_count,
                paid_image_count=obj.paid_image_count,
                thumbnail=obj.thumbnail,
                is_promotion=obj.is_promotion,
                is_purchased=obj.is_purchased,
                comments=convert_comments(obj.comments),
                product=convert_product(obj.product),
                hashtags=convert_hashtags(obj.hashtags),
                view_count=obj.view_count,
                like_count=obj.like_count,
                is_limited=obj.is_limited,
                is_published=obj.is_published,
                published_at=obj.published_at,
                created_at=obj.created_at,
                updated_at=obj.updated_at,
                channel=convert_channel(obj.channel),
                category=convert_category(obj.category),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_blogs(objs),
            series=MediaSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_blogs(series_objs)),
        )

        return 200, data

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, ulid: str, input: BlogUpdateIn = Form(...), thumbnail: UploadedFile | None = File(None)):
        log.info("request", ulid=ulid, input=input, thumbnail=thumbnail)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = BlogUpdateDTO(**input.model_dump())
        update_ret = update_blog(user_id, ulid, dto, thumbnail)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(update_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.delete("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, input: BulkDeleteIn):
        log.info("request", ulids=input.ulids)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_blogs(user_id, input.ulids)
        if delete_ret.is_err:
            message = delete_ret.err_value.message
            match delete_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(delete_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/ai/proofread", response={200: BlogAiProofreadOut, 400: ErrorOut, 500: ErrorOut})
    def create_ai_proofread(request: HttpRequest, input: BlogAiProofreadIn):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ask_ret = ask_blog_proofread_ai(user_id, input.html, input.instruction, input.provider)
        if ask_ret.is_err:
            message = ask_ret.err_value.message
            match ask_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ask_ret.err_value)

        ai = ask_ret.ok_value
        return 200, BlogAiProofreadOut(provider=ai.provider, model=ai.model, edits=[BlogAiEditOut(kind=e.kind, before=e.before, after=e.after, reason=e.reason) for e in ai.edits])

    @staticmethod
    @router.post("/ai/format", response={200: BlogAiFormatOut, 400: ErrorOut, 500: ErrorOut})
    def create_ai_format(request: HttpRequest, input: BlogAiFormatIn):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ask_ret = ask_blog_format_ai(user_id, input.html, input.kinds, input.is_text_keep, input.instruction, input.provider)
        if ask_ret.is_err:
            message = ask_ret.err_value.message
            match ask_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ask_ret.err_value)

        ai = ask_ret.ok_value
        return 200, BlogAiFormatOut(provider=ai.provider, model=ai.model, html=ai.html, changes=ai.changes)

    @staticmethod
    @router.post("/ai/design", response={200: BlogAiDesignOut, 400: ErrorOut, 500: ErrorOut})
    def create_ai_design(request: HttpRequest, input: BlogAiDesignIn):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ask_ret = ask_blog_design_ai(user_id, input.html, input.color, input.mood, input.kinds, input.instruction, input.provider)
        if ask_ret.is_err:
            message = ask_ret.err_value.message
            match ask_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ask_ret.err_value)

        ai = ask_ret.ok_value
        return 200, BlogAiDesignOut(provider=ai.provider, model=ai.model, html=ai.html, changes=ai.changes)

    @staticmethod
    @router.post("/ai/title", response={200: BlogAiTitleOut, 400: ErrorOut, 500: ErrorOut})
    def create_ai_title(request: HttpRequest, input: BlogAiTitleIn):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ask_ret = ask_blog_title_ai(user_id, input.html, input.provider)
        if ask_ret.is_err:
            message = ask_ret.err_value.message
            match ask_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ask_ret.err_value)

        ai = ask_ret.ok_value
        return 200, BlogAiTitleOut(provider=ai.provider, model=ai.model, titles=ai.titles, content=ai.content)

    @staticmethod
    @router.post("/ai/write", response={200: BlogAiWriteOut, 400: ErrorOut, 500: ErrorOut})
    def create_ai_write(request: HttpRequest, input: BlogAiWriteIn):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ask_ret = ask_blog_write_ai(user_id, input.html, input.context, input.instruction, input.provider)
        if ask_ret.is_err:
            message = ask_ret.err_value.message
            match ask_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ask_ret.err_value)

        ai = ask_ret.ok_value
        return 200, BlogAiWriteOut(provider=ai.provider, model=ai.model, mode=ai.mode, html=ai.html)
