import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { toQuery } from 'lib/query/client'
import { queryKeys } from 'lib/query/keys'
import { globalAdvertisesQuery } from 'lib/query/options'
import { getPersonalAdvertises, postAdvertiseLog } from 'api/internal/advertise'
import { AdLogSource, AdLogType, MediaType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import ButtonMore from 'components/parts/Button/More'
import Card from 'components/parts/Card'
import AdvertiseLargeCard from 'components/widgets/Card/Advertise/Large'
import style from './Advertise.module.scss'

const FOLD_COUNT = 1

interface Props {
  mediaType: MediaType
  mediaUlid: string
  userUlid: string
  isVideoOnly?: boolean
  isAutoPlay?: boolean
  className?: string
}

export default function Advertise(props: Props): React.JSX.Element {
  const { mediaType, mediaUlid, userUlid, isVideoOnly = false, isAutoPlay = true, className } = props

  const { t } = useTranslation()
  const globals = useQuery(globalAdvertisesQuery(isVideoOnly))
  const personals = useQuery({ queryKey: queryKeys.userAdvertises(userUlid), queryFn: () => toQuery(getPersonalAdvertises(userUlid)), enabled: userUlid !== '' })
  const [isMore, setIsMore] = useState<boolean>(false)
  const [isGlobal, setIsGlobal] = useState<boolean | null>(null)
  const [personalUlids, setPersonalUlids] = useState<string[]>([])

  const personalItems = personals.data?.items ?? []
  const globalItems = globals.data?.items ?? []
  const isAdvertise = globals.data?.isAdvertise ?? true
  const isOpen = isGlobal ?? isAdvertise
  const isFoldable = personalItems.length > FOLD_COUNT
  const visibleItems = isFoldable && !isMore ? personalItems.slice(0, FOLD_COUNT) : personalItems

  const handleClick = (ulid: string) => postAdvertiseLog(ulid, { mediaType, mediaUlid, type: AdLogType.Click, source: AdLogSource.Aside })
  const handleGlobal = () => setIsGlobal(!isOpen)
  const handlePersonal = (ulid: string) => setPersonalUlids(personalUlids.includes(ulid) ? personalUlids.filter((v) => v !== ulid) : [...personalUlids, ulid])
  const handleMore = () => setIsMore(!isMore)

  if (personalItems.length === 0 && globalItems.length === 0) return <></>

  return (
    <Card className={cx(style.group, className)}>
      <div className={style.title}>{t('advertise.title')}</div>
      <div className={style.list}>
        {globalItems.map((item) => (
          <AdvertiseLargeCard
            key={item.ulid}
            item={item}
            name={item.author?.nickname ?? ''}
            label={t('advertise.globalLabel')}
            color="orange"
            isOpen={isOpen}
            isAutoPlay={isAutoPlay && isAdvertise}
            onClick={() => handleClick(item.ulid)}
            onToggle={handleGlobal}
          />
        ))}
        {visibleItems.map((item) => (
          <AdvertiseLargeCard
            key={item.ulid}
            item={item}
            name={item.author?.nickname ?? ''}
            label={t('advertise.channelLabel')}
            color="green"
            isOpen={personalUlids.includes(item.ulid)}
            isAutoPlay={isAutoPlay}
            onToggle={() => handlePersonal(item.ulid)}
          />
        ))}
      </div>
      {isFoldable && (
        <ButtonMore name={isMore ? t('action.close') : t('action.more')} onClick={handleMore} />
      )}
    </Card>
  )
}
