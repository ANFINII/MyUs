import { MouseEvent, RefCallback } from 'react'
import { Chat } from 'types/internal/media/output'
import { useRouter } from 'components/hooks/useRouter'
import Avatar from 'components/parts/Avatar'
import IconResize from 'components/parts/Icon/Resize'
import style from './SectionNav.module.scss'

interface Props {
  navRef: RefCallback<HTMLDivElement>
  list: Chat[]
  onNav: () => void
  onResize: (e: MouseEvent) => void
}

export default function SectionNav(props: Props): React.JSX.Element {
  const { navRef, list, onNav, onResize } = props

  const router = useRouter()

  const handleRouter = (ulid: string) => router.push(`/media/chat/${ulid}`)

  return (
    <div ref={navRef} className={style.chat_section_nav}>
      <div className={style.nav_toggle} onClick={onNav}>
        <IconResize size="15" />
      </div>
      <div className={style.nav_area}>
        {list.map((item) => (
          <div key={item.ulid} className={style.nav_item} onClick={() => handleRouter(item.ulid)}>
            <Avatar src={item.channel.avatar} size="40" />
            <div className={style.nav_text}>
              <h3 className={style.nav_title} title={item.title}>
                {item.title}
              </h3>
              <p className={style.nav_channel} title={item.channel.name}>
                {item.channel.name}
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className={style.nav_resize} onMouseDown={onResize} />
    </div>
  )
}
