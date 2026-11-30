import { useTranslation } from 'react-i18next'
import { BlogDetailsOut } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import { buildToc } from 'utils/functions/media/blog'
import Main from 'components/layout/Main'
import BlogArticle from 'components/widgets/BlogArticle'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaSeriesPager from 'components/widgets/Media/Series/Pager'
import Paywall from 'components/widgets/Paywall'
import PaywallMembership from 'components/widgets/Paywall/Membership'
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

  const isMemberLocked = other.isLimited && !other.mediaUser.isMember
  const isLocked = !isMemberLocked && !!product && paidText === '' && !isPurchased
  const article = buildToc(richtext, paidText)

  return (
    <Main metaTitle="Blog">
      <MediaDetail isPublished={isPublished}>
        <div className={style.media_detail}>
          <div className={style.main}>
            <h1 className={style.title}>{other.title}</h1>
            {article.headings.length > 0 && <TocMobile headings={article.headings} className={style.mobile_toc} />}
            {isMemberLocked ? (
              <PaywallMembership channelUlid={other.channel.ulid} />
            ) : (
              <BlogArticle richtext={article.richtext} paidText={article.paidText} isPromotion={isPromotion} />
            )}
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
        <MediaDetailCommon media={{ mediaPath: MediaPath.Blog, ...other }} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
