import { useRef, useState } from 'react'
import ActionList from 'components/parts/Action/List'
import ButtonCircle from 'components/parts/Button/Circle'
import IconSort from 'components/parts/Icon/Sort'
import style from './SortMenu.module.scss'

interface Props {
  title: string
  size?: string
  items: React.ComponentProps<typeof ActionList>['items']
}

export default function SortMenu(props: Props): React.JSX.Element {
  const { title, size = '16', items } = props

  const menuRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState<boolean>(false)

  const handleOpen = () => setIsOpen(!isOpen)
  const handleClose = () => setIsOpen(false)

  return (
    <div ref={menuRef} className={style.sort}>
      <ButtonCircle title={title} icon={<IconSort size={size} type="down" />} background="white" isPressed={isOpen} className={style.tool} onClick={handleOpen} />
      <div className={style.list}>
        <ActionList open={isOpen} onClose={handleClose} size="s" triggerRef={menuRef} items={items} />
      </div>
    </div>
  )
}
