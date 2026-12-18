import { useTranslation } from 'react-i18next'
import { BlogDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import { buildToc } from 'utils/functions/media/blog'
import { isMemberLocked } from 'utils/functions/media/common'
import Main from 'components/layout/Main'
import BlogArticle from 'components/widgets/BlogArticle'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaSeriesPager from 'components/widgets/Media/Series/Pager'
import MemberGate from 'components/widgets/MemberGate'
import Paywall from 'components/widgets/Paywall'
import Toc from 'components/widgets/Toc'
import TocMobile from 'components/widgets/Toc/Mobile'
import style from './BlogDetail.module.scss'

interface Props {
  data: BlogDetailsOut
}

export default function BlogDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { richtext, paidText, isPromotion, isPurchased, isPublished, product, ...other } = detail

  const { t } = useTranslation()

  const media = { mediaPath: MediaPath.Blog, ...other }
  const isLocked = !isMemberLocked(media) && !!product && paidText === '' && !isPurchased
  const article = buildToc(richtext, paidText)

  return (
    <Main metaTitle={metaTitle(`/media/blog/${detail.ulid}`, { title: detail.title, owner: detail.channel.name })}>
      <MediaDetail isPublished={isPublished}>
        <MemberGate media={media}>
          <div className={style.media_detail}>
            <div className={style.main}>
              <h1 className={style.title}>{other.title}</h1>
              {article.headings.length > 0 && <TocMobile headings={article.headings} className={style.mobile_toc} />}
              <BlogArticle richtext={article.richtext} paidText={article.paidText} isPromotion={isPromotion} />
              {isLocked && product && <Paywall title={t('media.blog.paywallTitle')} notice={t('media.blog.paywallNotice')} product={product} />}
              <MediaSeriesPager
                series={series}
                mediaPath={MediaPath.Blog}
                ulid={other.ulid}
                prevLabel={t('media.blog.prevArticle')}
                nextLabel={t('media.blog.nextArticle')}
                className={style.pager}
              />
            </div>
            <aside className={style.side}>{article.headings.length > 0 && <Toc headings={article.headings} className={style.toc} />}</aside>
          </div>
          <MediaDetailCommon media={media} list={list} series={series} />
        </MemberGate>
      </MediaDetail>
    </Main>
  )
}
