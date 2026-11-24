import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { toQuery } from 'lib/query/client'
import { queryKeys } from 'lib/query/keys'
import { globalAdvertisesQuery } from 'lib/query/options'
import { getUserAdvertises } from 'api/internal/advertise'
import VStack from 'components/parts/Stack/Vertical'
import AdvertiseCard from 'components/widgets/Card/Advertise'
import AdvertiseLargeCard from 'components/widgets/Card/Advertise/Large'

interface Props {
  userUlid: string
  channelName: string
  categoryUlid: string
  isLarge?: boolean
  isVideoOnly?: boolean
  isAutoPlay?: boolean
  className?: string
}

export default function Advertise(props: Props): React.JSX.Element {
  const { userUlid, channelName, categoryUlid, isLarge = false, isVideoOnly = false, isAutoPlay = true, className } = props

  const { t } = useTranslation()
  const [isGlobalOpen, setIsGlobalOpen] = useState<boolean | null>(null)
  const advertises = useQuery({ queryKey: queryKeys.userAdvertises(userUlid), queryFn: () => toQuery(getUserAdvertises(userUlid)), enabled: userUlid !== '' })
  const globalAdvertises = useQuery(globalAdvertisesQuery(categoryUlid))
  const items = advertises.data?.items ?? []
  const globalItems = (globalAdvertises.data?.items ?? []).filter((item) => !isVideoOnly || item.video !== '')
  const isAdvertise = globalAdvertises.data?.isAdvertise ?? true
  const isOpen = isGlobalOpen ?? isAdvertise

  const handleGlobalOpen = () => setIsGlobalOpen(!isOpen)

  if (items.length === 0 && globalItems.length === 0) return <></>

  return (
    <VStack gap="8" className={className}>
      {globalItems.map((item) =>
        isLarge ? (
          <AdvertiseLargeCard key={item.ulid} item={item} name={item.author?.nickname ?? ''} label={t('advertise.globalLabel')} isOpen={isOpen} isAutoPlay={isAutoPlay && isAdvertise} onToggle={handleGlobalOpen} />
        ) : (
          <AdvertiseCard key={item.ulid} item={item} name={item.author?.nickname} label={t('advertise.globalLabel')} />
        ),
      )}
      {items.map((item) => (
        <AdvertiseCard key={item.ulid} item={item} name={channelName} label={t('advertise.channelLabel')} />
      ))}
    </VStack>
  )
}
