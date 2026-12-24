import { MouseEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { addHeadingLinks, decorateCodeBlocks } from 'utils/functions/media/blog'
import { useRouter } from 'components/hooks/useRouter'
import Alert from 'components/parts/Alert'
import FormatHtml from 'components/widgets/FormatHtml'
import LightBoxOverlay from 'components/widgets/LightBox/Overlay'
import style from './BlogArticle.module.scss'

const COPIED_MS = 2000

interface Props {
  richtext: string
  paidText: string
  isPromotion: boolean
  isFade?: boolean
}

export default function BlogArticle(props: Props): React.JSX.Element {
  const { richtext, paidText, isPromotion, isFade } = props

  const router = useRouter()
  const { t } = useTranslation()
  const [zoomSrc, setZoomSrc] = useState<string>('')

  const decorate = (html: string) => addHeadingLinks(decorateCodeBlocks(html, t('action.copy')), t('action.copyLink'))

  const showCopied = (button: HTMLButtonElement) => {
    button.setAttribute('data-copied', '')
    setTimeout(() => button.removeAttribute('data-copied'), COPIED_MS)
  }

  const copyText = async (button: HTMLButtonElement, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return
    }
    showCopied(button)
  }

  const handleClick = async (e: MouseEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Element)) return
    if (e.target instanceof HTMLImageElement && !e.target.closest('a')) {
      setZoomSrc(e.target.src)
      return
    }
    const button = e.target.closest('button')
    if (!button) return
    if (button.hasAttribute('data-code-copy')) {
      await copyText(button, button.parentElement?.querySelector('pre')?.textContent ?? '')
      return
    }
    if (button.hasAttribute('data-heading-link')) {
      const id = button.parentElement?.id ?? ''
      await copyText(button, router.buildUrl(`${router.pathname}#${id}`))
    }
  }

  return (
    <div className={cx(style.article, isFade && style.fade)} onClick={handleClick}>
      {isPromotion && <Alert type="info">{t('media.blog.promotion')}</Alert>}
      <FormatHtml content={decorate(richtext)} isSponsored={isPromotion} />
      {paidText !== '' && (
        <>
          <p className={style.paid_line}>{t('media.blog.paidLine')}</p>
          <FormatHtml content={decorate(paidText)} isSponsored={isPromotion} />
        </>
      )}
      {zoomSrc !== '' && <LightBoxOverlay src={zoomSrc} onClose={() => setZoomSrc('')} />}
    </div>
  )
}
