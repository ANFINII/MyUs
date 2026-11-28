import { useTranslation } from 'react-i18next'
import { MessagePoll as MessagePollType } from 'types/internal/message'
import cx from 'utils/functions/cx'
import style from './MessagePoll.module.scss'

interface Props {
  poll: MessagePollType
  isOwner: boolean
  isDisabled: boolean
  onVote?: (optionUlids: string[]) => void
  onClose?: () => void
}

export default function MessagePoll(props: Props): React.JSX.Element {
  const { poll, isOwner, isDisabled, onVote, onClose } = props
  const { isMultiple, isClosed, voterCount, options } = poll

  const { t } = useTranslation()

  const isVoteDisabled = isDisabled || isClosed || !onVote

  const handleVote = (ulid: string) => {
    const voted = options.filter((o) => o.isVoted).map((o) => o.ulid)
    const isVoted = voted.includes(ulid)
    if (isMultiple) return onVote?.(isVoted ? voted.filter((u) => u !== ulid) : [...voted, ulid])
    onVote?.(isVoted ? [] : [ulid])
  }

  return (
    <div className={style.poll}>
      <ul className={style.options}>
        {options.map((o) => (
          <li key={o.ulid}>
            <button type="button" className={cx(style.option, o.isVoted && style.voted)} disabled={isVoteDisabled} onClick={() => handleVote(o.ulid)}>
              <span className={style.bar} style={{ width: `${voterCount > 0 ? Math.round((o.voteCount / voterCount) * 100) : 0}%` }} />
              <span className={style.text}>{o.text}</span>
              <span className={style.count}>{o.voteCount}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={style.footer}>
        <span>{t('message.poll.voterCount', { count: voterCount })}</span>
        {isMultiple && <span>{t('message.poll.multiple')}</span>}
        {isClosed && <span>{t('message.poll.closed')}</span>}
        {!isClosed && isOwner && onClose && (
          <button type="button" className={style.close} onClick={onClose}>
            {t('message.poll.close')}
          </button>
        )}
      </div>
    </div>
  )
}
