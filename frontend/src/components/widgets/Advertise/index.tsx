import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { toQuery } from 'lib/query/client'
import { queryKeys } from 'lib/query/keys'
import { globalAdvertisesQuery } from 'lib/query/options'
import { getPersonalAdvertises } from 'api/internal/advertise'
import VStack from 'components/parts/Stack/Vertical'
import AdvertiseLargeCard from 'components/widgets/Card/Advertise/Large'

interface Props {
  userUlid: string
  isVideoOnly?: boolean
  isAutoPlay?: boolean
  className?: string
}

export default function Advertise(props: Props): React.JSX.Element {
  const { userUlid, isVideoOnly = false, isAutoPlay = true, className } = props

  const { t } = useTranslation()
  const [isGlobalOpen, setIsGlobalOpen] = useState<boolean | null>(null)
  const [openUlids, setOpenUlids] = useState<string[]>([])
  const advertises = useQuery({ queryKey: queryKeys.userAdvertises(userUlid), queryFn: () => toQuery(getPersonalAdvertises(userUlid)), enabled: userUlid !== '' })
  const globalAdvertises = useQuery(globalAdvertisesQuery(isVideoOnly))

  const items = advertises.data?.items ?? []
  const globalItems = globalAdvertises.data?.items ?? []
  const isAdvertise = globalAdvertises.data?.isAdvertise ?? true
  const isOpen = isGlobalOpen ?? isAdvertise

  const handleGlobalOpen = () => setIsGlobalOpen(!isOpen)
  const handleChannelOpen = (ulid: string) => setOpenUlids(openUlids.includes(ulid) ? openUlids.filter((v) => v !== ulid) : [...openUlids, ulid])

  if (items.length === 0 && globalItems.length === 0) return <></>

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
          onToggle={handleGlobalOpen}
        />
      ))}
      {items.map((item) => (
        <AdvertiseLargeCard
          key={item.ulid}
          item={item}
          name={item.author?.nickname ?? ''}
          label={t('advertise.channelLabel')}
          color="green"
          isOpen={openUlids.includes(item.ulid)}
          isAutoPlay={isAutoPlay}
          onToggle={() => handleChannelOpen(item.ulid)}
        />
      ))}
    </VStack>
  )
}
