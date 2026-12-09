import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { toQuery } from 'lib/query/client'
import { queryKeys } from 'lib/query/keys'
import { globalAdvertisesQuery } from 'lib/query/options'
import { getPersonalAdvertises } from 'api/internal/advertise'
import Button from 'components/parts/Button'
import VStack from 'components/parts/Stack/Vertical'
import AdvertiseLargeCard from 'components/widgets/Card/Advertise/Large'

const FOLD_COUNT = 1

interface Props {
  userUlid: string
  isVideoOnly?: boolean
  isAutoPlay?: boolean
  className?: string
}

export default function Advertise(props: Props): React.JSX.Element {
  const { userUlid, isVideoOnly = false, isAutoPlay = true, className } = props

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
  const isFolded = !isMore && personalItems.length > FOLD_COUNT
  const visibleItems = isFolded ? personalItems.slice(0, FOLD_COUNT) : personalItems

  const handleMore = () => setIsMore(true)
  const handleGlobal = () => setIsGlobal(!isOpen)
  const handlePersonal = (ulid: string) => setPersonalUlids(personalUlids.includes(ulid) ? personalUlids.filter((v) => v !== ulid) : [...personalUlids, ulid])

  if (personalItems.length === 0 && globalItems.length === 0) return <></>

  return (
    <VStack gap="8" className={className}>
      {globalItems.map((item) => (
        <AdvertiseLargeCard
          key={item.ulid}
          item={item}
          name={item.author?.nickname ?? ''}
          label={t('advertise.globalLabel')}
          color="orange"
          isOpen={isOpen}
          isAutoPlay={isAutoPlay && isAdvertise}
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
      {isFolded && <Button name={t('advertise.more')} onClick={handleMore} />}
    </VStack>
  )
}
