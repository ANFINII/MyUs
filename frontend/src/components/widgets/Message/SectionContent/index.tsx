import { useTranslation } from 'react-i18next'
import { ChatDetail } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import Divide from 'components/parts/Divide'
import IconCross from 'components/parts/Icon/Cross'
import HStack from 'components/parts/Stack/Horizontal'
import Advertise from 'components/widgets/Advertise'
import Hashtags from 'components/widgets/Media/Hashtags'
import ProfileInfo from 'components/widgets/ProfileInfo'
import SubscribeButton from 'components/widgets/SubscribeButton'
import View from 'components/widgets/View'
import style from './SectionContent.module.scss'

interface Props {
  detail: ChatDetail
  subscribeCount: number
  isContent: boolean
  isContentExpand: boolean
  isFollowDisable: boolean
  onModal: () => void
  onSubscribe: () => void
  onContentExpand: () => void
  onClose: () => void
}

export default function SectionContent(props: Props): React.JSX.Element {
  const { detail, subscribeCount, isContent, isContentExpand, isFollowDisable, onModal, onSubscribe, onContentExpand, onClose } = props
  const { content, channel, hashtags, mediaUser } = detail

  const { t } = useTranslation()

  return (
    <div className={cx(style.content, isContent && style.active)}>
      <div className={style.header}>
        <button type="button" aria-label={t('action.close')} title={t('action.close')} className={style.close} onClick={onClose}>
          <IconCross size="20" />
        </button>
      </div>
      <div className={style.body}>
        <div className={style.left}>
          {hashtags.length > 0 && (
            <>
              <Hashtags hashtags={hashtags} mediaPath={MediaPath.Chat} />
              <Divide />
            </>
          )}
          <HStack gap="4">
            <ProfileInfo avatar={channel.avatar} ulid={channel.ownerUlid} name={channel.name} countLabel={t('count.subscribers')} count={subscribeCount} />
            <div className={style.subscribe}>
              <SubscribeButton isSubscribe={mediaUser.isSubscribe} disabled={isFollowDisable} onModal={onModal} onSubscribe={onSubscribe} />
            </div>
          </HStack>
          <div className={style.content_detail}>
            <View isView={isContentExpand} onView={onContentExpand} content={isContentExpand ? t('view.collapse') : t('view.expand')}>
              <div className={cx(style.content_body, isContentExpand && style.active)}>
                <p>{content}</p>
              </div>
            </View>
          </div>
        </div>
        <div className={style.right}>
          <Advertise userUlid={channel.ownerUlid} channelName={channel.name} isLarge />
        </div>
      </div>
    </div>
  )
}
