import { MouseEvent, RefCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { ChatOut } from 'api/schema/media'
import cx from 'utils/functions/cx'
import { daysUntil } from 'utils/functions/datetime'
import { useRouter } from 'components/hooks/useRouter'
import ExImage from 'components/parts/ExImage'
import IconArrow from 'components/parts/Icon/Arrow'
import IconClock from 'components/parts/Icon/Clock'
import IconResize from 'components/parts/Icon/Resize'
import Resizer from 'components/parts/Resizer'
import CardName from 'components/widgets/Card/Name'
import CardTitle from 'components/widgets/Card/Title'
import LimitedMark from 'components/widgets/LimitedMark'
import style from './SectionNav.module.scss'

interface Props {
  navRef: RefCallback<HTMLDivElement>
  ulid: string
  list: ChatOut[]
  isDrawer: boolean
  onNav: () => void
  onDrawer: () => void
  onSelect: () => void
  onResize: (e: MouseEvent) => void
}

export default function SectionNav(props: Props): React.JSX.Element {
  const { navRef, ulid, list, isDrawer, onNav, onDrawer, onSelect, onResize } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleRouter = (ulid: string) => {
    onSelect()
    router.push(`/media/chat/${ulid}`)
  }

  return (
    <>
      <div className={cx(style.nav_backdrop, isDrawer && style.open)} onClick={onDrawer} />
      <div ref={navRef} className={cx(style.chat_section_nav, isDrawer && style.open)}>
        <div className={style.nav_back} onClick={onDrawer}>
          <IconArrow size="16" type="left" />
          <span>{t('status.back')}</span>
        </div>
        <div className={style.nav_toggle}>
          <button type="button" className={style.nav_toggle_button} onClick={onNav}>
            <IconResize size="16" />
          </button>
        </div>
        <div className={style.nav_area}>
          {list.map((item) => {
            const days = item.endsOn ? daysUntil(item.endsOn) : -1

            return (
              <div key={item.ulid} className={cx(style.nav_item, item.ulid === ulid && style.current)} onClick={() => handleRouter(item.ulid)}>
                <ExImage src={item.thumbnail} width="40" className={style.nav_thumbnail} />
                <div className={style.nav_text}>
                  <CardTitle title={item.title} lines={1} />
                  <div className={style.nav_sub}>
                    <div className={style.nav_by}>
                      {item.isLimited && <LimitedMark />}
                      <CardName title={item.channel.name} className={style.nav_channel}>
                        {item.channel.name}
                      </CardName>
                    </div>
                    {days >= 0 && (
                      <span className={cx(style.nav_days, days <= 3 && style.urgent)}>
                        <IconClock size="11" className={style.nav_clock} />
                        {days === 0 ? t('message.lastDay') : t('message.daysLeft', { count: days })}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <Resizer position="right" onResize={onResize} />
      </div>
    </>
  )
}
