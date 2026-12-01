from myus.domain.media.blog.data import BlogData
from myus.domain.media.blog.interface import BlogInterface
from myus.domain.payment.data import Money
from myus.domain.payment.product.data import ProductData
from myus.domain.payment.product.interface import ProductInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.payment import ProductType


@Result.shield_exception()
def create_blog_data(data: BlogData, price: Money | None) -> Result[int, FatalError]:
    repo = injector.get(BlogInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    new_ids = ids_ret.ok_value
    assert len(new_ids) == 1, "作成に失敗しました"

    if price is not None:
        product_repo = injector.get(ProductInterface)
        product = ProductData(id=0, ulid="", seller_id=data.channel.owner.id, type=ProductType.BLOG, object_id=new_ids[0], price=price)
        product_ret = product_repo.bulk_save([product])
        if product_ret.is_err:
            return Result.err(product_ret.err_value)

    return Result.ok(new_ids[0])
