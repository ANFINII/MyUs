import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useShare } from 'components/hooks/useShare'
import ActionList from 'components/parts/Action/List'
import Button from 'components/parts/Button'
import IconCardText from 'components/parts/Icon/CardText'
import IconCopy from 'components/parts/Icon/Copy'
import IconShare from 'components/parts/Icon/Share'
import style from './Share.module.scss'

interface Props {
  path: string
  title: string
}

export default function ShareButton(props: Props): React.JSX.Element {
  const { path, title } = props

  const { t } = useTranslation()
  const { handleCopyLink, handleCopyTitleLink } = useShare()
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const triggerRef = useRef<HTMLDivElement>(null)

  const handleMenu = () => setIsMenu(!isMenu)

  const actionItems = [
    { icon: <IconCopy size="16" />, label: t('action.copyLink'), onClick: () => handleCopyLink(path) },
    { icon: <IconCardText size="16" />, label: t('share.titleLink'), onClick: () => handleCopyTitleLink(path, title) },
  ]

  return (
    <div ref={triggerRef} className={style.share}>
      <Button name={t('share.button')} size="s" icon={<IconShare size="1em" />} onClick={handleMenu} />
      <div className={style.share_list}>
        <ActionList open={isMenu} onClose={handleMenu} size="m" triggerRef={triggerRef} items={actionItems} />
      </div>
    </div>
  )
}
