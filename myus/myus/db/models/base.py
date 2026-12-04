from django.contrib import admin
from myus.utils.enum.media import CommentType
from myus.utils.functions.map import comment_type_no_map
from .interaction import Comment, MediaLike


class MediaModel:
    id: int
    title: str
    view_count: int

    def __str__(self) -> str:
        return self.title

    @admin.display(description="like")
    def total_like(self) -> int:
        return MediaLike.objects.filter(media_type=self.__class__.__name__, object_id=self.id).count()

    @admin.display(description="comment")
    def comment_count(self) -> int:
        class_name = self.__class__.__name__
        type_no = comment_type_no_map(CommentType(class_name))
        objs = Comment.objects.filter(type_no=type_no, object_id=self.id)
        return objs.count()

    def score(self) -> int:
        like_count = self.total_like()
        return int(self.view_count + like_count*10 + self.view_count*like_count/(self.view_count+1)*20)
