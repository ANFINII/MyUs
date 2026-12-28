import { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { markChangedBlocks } from 'utils/functions/media/blog'
import { sanitizeHtml } from 'utils/functions/sanitize'
import Modal from 'components/parts/Modal'
import style from './Compare.module.scss'

interface Props {
  open: boolean
  title: string
  before: string
  beforeCaption?: string
  after?: string
  afterCaption: string
  emptyText: string
  isMark?: boolean
  actions: ComponentProps<typeof Modal>['actions']
  side?: React.ReactNode
  footer?: React.ReactNode
  onClose: () => void
}

export default function Compare(props: Props): React.JSX.Element {
  const { open, title, before, beforeCaption, after, afterCaption, emptyText, isMark = false, actions, side, footer, onClose } = props

  const { t } = useTranslation()

  return (
    <Modal open={open} onClose={onClose} title={title} actions={actions} size="xl">
      <div className={style.compare}>
        <div className={style.columns}>
          <div className={style.column}>
            <span className={style.caption}>{beforeCaption ?? t('textEditor.ai.formatBefore')}</span>
            <div className={style.preview} dangerouslySetInnerHTML={{ __html: sanitizeHtml(before) }} />
          </div>
          <div className={style.column}>
            <span className={cx(style.caption, style.caption_after)}>{afterCaption}</span>
            {after ? (
              <div className={cx(style.preview, style.preview_after)} dangerouslySetInnerHTML={{ __html: sanitizeHtml(isMark ? markChangedBlocks(after, before) : after) }} />
            ) : (
              <div className={cx(style.preview, style.preview_after, style.preview_empty)}>{emptyText}</div>
            )}
          </div>
          {side && <div className={style.side}>{side}</div>}
        </div>
        <div className={style.footer}>{footer}</div>
      </div>
    </Modal>
  )
}
