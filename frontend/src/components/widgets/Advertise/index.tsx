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
import style from './Advertise.module.scss'

interface Props {
  userUlid: string
  channelName: string
  isLarge?: boolean
  className?: string
}

export default function Advertise(props: Props): React.JSX.Element {
  const { userUlid, channelName, isLarge = false, className } = props

  const { t } = useTranslation()
  const [isGlobalOpen, setIsGlobalOpen] = useState<boolean>(true)
  const advertises = useQuery({ queryKey: queryKeys.userAdvertises(userUlid), queryFn: () => toQuery(getUserAdvertises(userUlid)), enabled: userUlid !== '' })
  const globalAdvertises = useQuery(globalAdvertisesQuery())
  const items = advertises.data?.items ?? []
  const globalItems = globalAdvertises.data?.items ?? []

  const handleGlobalOpen = () => setIsGlobalOpen(!isGlobalOpen)

  if (items.length === 0 && globalItems.length === 0) return <></>

  return (
    <VStack gap="4" className={className}>
      {globalItems.map((item) =>
        isLarge && isGlobalOpen ? (
          <AdvertiseLargeCard key={item.ulid} item={item} name={item.author?.nickname ?? ''} label={t('advertise.globalLabel')} onClose={handleGlobalOpen} />
        ) : (
          <div key={item.ulid} className={style.global}>
            <AdvertiseCard item={item} name={item.author?.nickname} label={t('advertise.globalLabel')} />
            {isLarge && (
              <button type="button" className={style.expand} onClick={handleGlobalOpen}>
                {t('advertise.expand')}
              </button>
            )}
          </div>
        ),
      )}
      {items.map((item) => (
        <AdvertiseCard key={item.ulid} item={item} name={channelName} label={t('advertise.channelLabel')} />
      ))}
    </VStack>
  )
}
