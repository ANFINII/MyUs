import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { BlogDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { buildToc } from 'utils/functions/media/blog'
import { isMemberLocked } from 'utils/functions/media/common'
import { useMediaAside } from 'components/hooks/useMediaAside'
import Main from 'components/layout/Main'
import BlogArticle from 'components/widgets/BlogArticle'
import MediaAsideButton from 'components/widgets/Button/MediaAside'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaSeriesPager from 'components/widgets/Media/Series/Pager'
import Paywall from 'components/widgets/Paywall'
import Toc from 'components/widgets/Toc'
import TocBar from 'components/widgets/Toc/Bar'
import style from './BlogDetail.module.scss'

interface Props {
  data: BlogDetailsOut
}

export default function BlogDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { richtext, paidText, paidTextCount, paidImageCount, isPromotion, isPurchased, isPublished, product, ...other } = detail

  const { t, i18n } = useTranslation()
  const { isWide, isAside } = useMediaAside()

  const media = { mediaPath: MediaPath.Blog, ...other }
  const isLocked = !isMemberLocked(media) && !!product && paidText === '' && !isPurchased
  const article = buildToc(richtext, paidText)
  const text = paidTextCount.toLocaleString(i18n.language)
  const textRest = paidImageCount > 0 ? t('media.blog.paidRest', { text, count: paidImageCount }) : t('media.blog.paidTextRest', { text })
  const rest = paidTextCount > 0 ? textRest : t('media.blog.paidImageRest', { count: paidImageCount })
  const isToc = article.headings.length > 0
  const isTocBar = !isWide || isAside
  const labels = paidTextCount + paidImageCount > 0 ? [rest] : []

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <div className={cx(style.body, isAside && style.aside)}>
          {isToc && !isMemberLocked(media) && <TocBar title={other.title} headings={article.headings} isPinned={isTocBar} className={style.toc_bar} />}
          <div className={cx(style.media_detail, isAside && style.aside)}>
            <div className={style.main}>
              <div className={style.head}>
                <h1 className={style.title}>{other.title}</h1>
                <MediaAsideButton />
              </div>
              <BlogArticle richtext={article.richtext} paidText={article.paidText} isPromotion={isPromotion} isFade={isLocked} />
              {isLocked && product && <Paywall kind="read" heading={t('media.blog.paywallTitle')} title={other.title} thumbnail={other.thumbnail} name={t('media.blog.rest')} labels={labels} isCenter channel={other.channel} product={product} queryKey={queryKeys.mediaBlog(other.ulid)} />}
              <MediaSeriesPager
                series={series}
                mediaPath={MediaPath.Blog}
                ulid={other.ulid}
                prevLabel={t('media.blog.prevArticle')}
                nextLabel={t('media.blog.nextArticle')}
                className={style.pager}
              />
            </div>
            {isToc && !isTocBar && (
              <aside className={style.side}>
                <Toc headings={article.headings} className={style.toc} />
              </aside>
            )}
          </div>
        </div>
        <MediaDetailCommon media={media} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
