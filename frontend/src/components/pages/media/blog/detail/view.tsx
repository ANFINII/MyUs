import { useTranslation } from 'react-i18next'
import { BlogDetails } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import { buildToc } from 'utils/functions/media/blog'
import Main from 'components/layout/Main'
import BlogArticle from 'components/widgets/BlogArticle'
import BlogToc from 'components/widgets/BlogToc'
import BlogTocMobile from 'components/widgets/BlogToc/Mobile'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaSeriesPager from 'components/widgets/Media/Series/Pager'
import Paywall from 'components/widgets/Paywall'
import style from './BlogDetail.module.scss'

interface Props {
  data: BlogDetails
}

export default function BlogDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { richtext, paidText, isPromotion, isPurchased, isPublished, product, ...other } = detail

  const { t } = useTranslation()

  const isLocked = !!product && paidText === '' && !isPurchased
  const article = buildToc(richtext, paidText)

  return (
    <Main metaTitle="Blog">
      <MediaDetail isPublished={isPublished}>
        <div className={style.media_detail}>
          <div className={style.main}>
            <h1 className={style.title}>{other.title}</h1>
            {article.headings.length > 0 && <BlogTocMobile headings={article.headings} className={style.mobile_toc} />}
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
          <aside className={style.side}>{article.headings.length > 0 && <BlogToc headings={article.headings} className={style.toc} />}</aside>
        </div>
        <MediaDetailCommon media={{ mediaPath: MediaPath.Blog, ...other }} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
