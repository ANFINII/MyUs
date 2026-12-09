import { ChangeEvent, KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { MediaMeOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconSearch from 'components/parts/Icon/Search'
import Modal from 'components/parts/Modal'
import Spinner from 'components/parts/Spinner'
import Tabs from 'components/parts/Tabs'
import CardTitle from 'components/widgets/Card/Title'
import MediaTypeIcon from 'components/widgets/Media/TypeIcon'
import style from './QuipMedia.module.scss'

interface Props {
  open: boolean
  mediaType: MediaType
  search: string
  items: MediaMeOut[]
  attachedUlids: string[]
  isMore: boolean
  loading: boolean
  onTab: (mediaType: MediaType) => void
  onSearchChange: (e: ChangeEvent<HTMLInputElement>) => void
  onSearch: () => void
  onMore: () => void
  onSelect: (item: MediaMeOut) => void
  onClose: () => void
}

export default function QuipMediaModal(props: Props): React.JSX.Element {
  const { open, mediaType, search, items, attachedUlids, isMore, loading, onTab, onSearchChange, onSearch, onMore, onSelect, onClose } = props

  const { t } = useTranslation()
  const { formatTimeAgo } = useDatetime()

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') onSearch()
  }

  const tabItems = Object.values(MediaType).map((type) => ({ key: type, label: type, icon: <MediaTypeIcon mediaType={type} size="18" /> }))

  return (
    <Modal open={open} onClose={onClose} title={t('quip.media.title')} actions={[{ name: t('action.close'), color: 'white', onClick: onClose }]}>
      <Tabs items={tabItems} selected={mediaType} onSelect={onTab} />
      <div className={style.search}>
        <input type="search" name="search" placeholder={t('quip.media.search')} value={search} className={style.input} onChange={onSearchChange} onKeyDown={handleKeyDown} />
        <button type="button" aria-label={t('quip.media.search')} className={style.icon} onClick={onSearch}>
          <IconSearch size="16" />
        </button>
      </div>
      <div className={style.area}>
        {items.length === 0 ? (
          <div className={style.center}>{loading ? <Spinner color="blue" /> : <p className={style.empty}>{t('quip.media.empty')}</p>}</div>
        ) : (
          <>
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
          </>
        )}
      </div>
    </Modal>
  )
}
