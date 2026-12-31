import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { metaTitle } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import { useShare } from 'components/hooks/useShare'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ActionList from 'components/parts/Action/List'
import Button from 'components/parts/Button'
import ButtonCircle from 'components/parts/Button/Circle'
import IconCardText from 'components/parts/Icon/CardText'
import IconCopy from 'components/parts/Icon/Copy'
import IconQuip from 'components/parts/Icon/Quip'
import IconShare from 'components/parts/Icon/Share'
import IconStopwatch from 'components/parts/Icon/Stopwatch'
import QuipCreateModal from 'components/widgets/Modal/QuipCreate'
import style from './Share.module.scss'

interface Props {
  path: string
  title: string
  name: string
  isTime?: boolean
  isUp?: boolean
  isCircle?: boolean
  className?: string
}

export default function ShareButton(props: Props): React.JSX.Element {
  const { path, title, name, isTime = false, isUp = false, isCircle = false, className } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { handleCopyLink, handleCopyTitleLink, handleCopyTimeLink } = useShare()
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isModal, setIsModal] = useState<boolean>(false)
  const triggerRef = useRef<HTMLDivElement>(null)

  const handleMenu = () => setIsMenu(!isMenu)
  const handleModal = () => setIsModal(!isModal)

  const handleCreate = () => {
    setIsModal(false)
    handleToast('share.quipShared', false)
  }

  const actionItems = [
    { icon: <IconCopy size="16" />, label: t('action.copyLink'), onClick: () => handleCopyLink(path) },
    { icon: <IconCardText size="16" />, label: t('share.titleLink'), onClick: () => handleCopyTitleLink(path, metaTitle(title, name)) },
    ...(isTime ? [{ icon: <IconStopwatch size="16" />, label: t('share.timeLink'), onClick: () => handleCopyTimeLink(path) }] : []),
    ...(user.isActive ? [{ icon: <IconQuip size="16" />, label: t('share.quip'), onClick: handleModal }] : []),
  ]

  return (
    <div ref={triggerRef} className={style.share}>
      {isCircle ? (
        <ButtonCircle title={t('share.button')} icon={<IconShare size="20" />} background="gray" className={className} onClick={handleMenu} />
      ) : (
        <Button name={t('share.button')} size="s" onClick={handleMenu} icon={<IconShare size="1em" />} />
      )}
      <div className={cx(style.share_list, isUp && style.up)}>
        <ActionList open={isMenu} onClose={handleMenu} size="m" triggerRef={triggerRef} items={actionItems} />
      </div>
      <QuipCreateModal open={isModal} text={`${title}\n${router.buildUrl(path)}`} onClose={handleModal} onCreate={handleCreate} />
    </div>
  )
}
