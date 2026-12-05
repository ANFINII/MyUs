import { useTranslation } from 'react-i18next'
import { MessagePollOut as MessagePollType } from 'api/schema/media/interaction/message'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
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
  const { voteLimit, voterCount, isClosed, endsAt, options } = poll

  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()

  const voted = options.filter((o) => o.isVoted).map((o) => o.ulid)
  const isVoteDisabled = isDisabled || isClosed || !onVote
  const isLimit = voteLimit > 1 && voted.length >= voteLimit

  const handleVote = (ulid: string) => {
    const isVoted = voted.includes(ulid)
    if (voteLimit === 1) return onVote?.(isVoted ? [] : [ulid])
    onVote?.(isVoted ? voted.filter((u) => u !== ulid) : [...voted, ulid])
  }

  return (
    <div className={style.poll}>
      <ul className={style.options}>
        {options.map((o) => (
          <li key={o.ulid}>
            <button type="button" className={cx(style.option, o.isVoted && style.voted)} disabled={isVoteDisabled || (isLimit && !o.isVoted)} onClick={() => handleVote(o.ulid)}>
              <span className={style.bar} style={{ width: `${voterCount > 0 ? Math.round((o.voteCount / voterCount) * 100) : 0}%` }} />
              <span className={style.text}>{o.text}</span>
              <span className={style.count}>{o.voteCount}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={style.footer}>
        <span>{t('message.poll.voterCount', { count: voterCount })}</span>
        {voteLimit > 1 && <span>{t('message.poll.voteLimitItem', { count: voteLimit })}</span>}
        {!isClosed && endsAt && <span>{t('message.poll.endsAtDatetime', { datetime: formatDatetime(endsAt) })}</span>}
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
