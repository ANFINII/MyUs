import { useTranslation } from 'react-i18next'
import { MediaMeOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import Modal from 'components/parts/Modal'
import Tabs from 'components/parts/Tabs'
import CardTitle from 'components/widgets/Card/Title'
import style from './QuipMedia.module.scss'

interface Props {
  open: boolean
  mediaType: MediaType
  items: MediaMeOut[]
  attachedUlids: string[]
  isMore: boolean
  loading: boolean
  onTab: (mediaType: MediaType) => void
  onMore: () => void
  onSelect: (item: MediaMeOut) => void
  onClose: () => void
}

export default function QuipMediaModal(props: Props): React.JSX.Element {
  const { open, mediaType, items, attachedUlids, isMore, loading, onTab, onMore, onSelect, onClose } = props

  const { t } = useTranslation()
  const { formatTimeAgo } = useDatetime()

  const tabItems = Object.values(MediaType).map((type) => ({ key: type, label: type }))

  return (
    <Modal open={open} onClose={onClose} title={t('quip.media.title')} actions={[{ name: t('action.close'), color: 'white', onClick: onClose }]}>
      <Tabs items={tabItems} selected={mediaType} onSelect={onTab} />
      {items.length === 0 && !loading && <p className={style.empty}>{t('quip.media.empty')}</p>}
      <ul className={style.list}>
        {items.map((item) => {
          const isAttached = attachedUlids.includes(item.ulid)
          return (
            <li key={item.ulid}>
              <button type="button" className={cx(style.item, isAttached && style.attached)} disabled={isAttached} onClick={() => onSelect(item)}>
                <ExImage src={item.thumbnail} width="96" height="54" className={style.thumbnail} />
                <span className={style.body}>
                  <CardTitle title={item.title} />
                  <span className={style.sub}>{formatTimeAgo(item.createdAt)}</span>
                </span>
                {isAttached && <span className={style.tag}>{t('quip.media.attached')}</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {isMore && (
        <div className={style.more}>
          <Button color="white" size="s" name={t('quip.more')} loading={loading} onClick={onMore} />
        </div>
      )}
    </Modal>
  )
}
