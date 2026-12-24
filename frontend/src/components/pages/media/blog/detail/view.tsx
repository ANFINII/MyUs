import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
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
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <div className={style.media_detail}>
          <div className={style.main}>
            <h1 className={style.title}>{other.title}</h1>
            {article.headings.length > 0 && <TocMobile headings={article.headings} className={style.mobile_toc} />}
            <BlogArticle richtext={article.richtext} paidText={article.paidText} isPromotion={isPromotion} />
            {isLocked && product && <Paywall kind="read" title={t('media.blog.paywallTitle')} channel={other.channel} product={product} queryKey={queryKeys.mediaBlog(other.ulid)} />}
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
      </MediaDetail>
    </Main>
  )
}
