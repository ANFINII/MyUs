import { useRef, useState } from 'react'
import cx from 'utils/functions/cx'
import ActionList from 'components/parts/Action/List'
import ButtonCircle from 'components/parts/Button/Circle'
import IconFilterLeft from 'components/parts/Icon/FilterLeft'
import style from './SortMenu.module.scss'

interface Props {
  title: string
  size?: string
  label?: string
  items: React.ComponentProps<typeof ActionList>['items']
}

export default function SortMenu(props: Props): React.JSX.Element {
  const { title, size = '16', label, items } = props

  const menuRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState<boolean>(false)

  const handleOpen = () => setIsOpen(!isOpen)
  const handleClose = () => setIsOpen(false)

  const icon = (
    <>
      <IconFilterLeft size={size} weight="bold" />
      {label && (
        <span className={style.label}>
          <span>{label}</span>
          {items.map((item) => (
            <span key={item.label} className={style.hidden}>
              {item.label}
            </span>
          ))}
        </span>
      )}
    </>
  )

  return (
    <div ref={menuRef} className={style.sort}>
      <ButtonCircle title={title} icon={icon} background="white" isPressed={isOpen} className={cx(style.tool, label && style.labeled)} onClick={handleOpen} />
      <div className={style.list}>
        <ActionList open={isOpen} onClose={handleClose} size="s" triggerRef={menuRef} items={items} />
      </div>
    </div>
  )
}
