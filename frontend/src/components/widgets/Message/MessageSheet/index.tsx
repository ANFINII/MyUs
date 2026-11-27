import { useState } from 'react'
import { ReactionEmoji } from 'utils/constants/enum'
import { reactionEmojiMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { ActionItem } from 'components/parts/Action/List'
import IconPlus from 'components/parts/Icon/Plus'
import style from './MessageSheet.module.scss'

const EMOJI_COUNT = 6

interface Props {
  actionItems: ActionItem[]
  onReaction?: (emoji: ReactionEmoji) => void
  onClose: () => void
}

export default function MessageSheet(props: Props): React.JSX.Element {
  const { actionItems, onReaction, onClose } = props

  const [isEmojiAll, setIsEmojiAll] = useState<boolean>(false)

  const emojis = Object.values(ReactionEmoji)

  const handleAction = (item: ActionItem) => {
    onClose()
    item.onClick()
  }

  return (
    <>
      <div className={style.backdrop} onClick={onClose} />
      <div className={style.sheet}>
        <div className={style.handle} />
        {onReaction && (
          <div className={style.emoji_list}>
            {(isEmojiAll ? emojis : emojis.slice(0, EMOJI_COUNT)).map((emoji) => (
              <button key={emoji} type="button" onClick={() => onReaction(emoji)}>
                {reactionEmojiMap[emoji]}
              </button>
            ))}
            {!isEmojiAll && (
              <button type="button" className={style.more} onClick={() => setIsEmojiAll(true)}>
                <IconPlus size="18" />
              </button>
            )}
          </div>
        )}
        <div className={style.action_list}>
          {actionItems.map((item) => (
            <button key={item.label} type="button" className={cx(style.item, item.danger && style.danger)} onClick={() => handleAction(item)}>
              <span className={style.icon}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
