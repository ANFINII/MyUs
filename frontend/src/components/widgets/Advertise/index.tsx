import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { toQuery } from 'lib/query/client'
import { queryKeys } from 'lib/query/keys'
import { globalAdvertisesQuery } from 'lib/query/options'
import { getUserAdvertises } from 'api/internal/advertise'
import VStack from 'components/parts/Stack/Vertical'
import AdvertiseCard from 'components/widgets/Card/Advertise'

interface Props {
  userUlid: string
  channelName: string
  className?: string
}

export default function Advertise(props: Props): React.JSX.Element {
  const { userUlid, channelName, className } = props

  const { t } = useTranslation()
  const advertises = useQuery({ queryKey: queryKeys.userAdvertises(userUlid), queryFn: () => toQuery(getUserAdvertises(userUlid)), enabled: userUlid !== '' })
  const globalAdvertises = useQuery(globalAdvertisesQuery())
  const items = advertises.data?.items ?? []
  const globalItems = globalAdvertises.data?.items ?? []

  if (items.length === 0 && globalItems.length === 0) return <></>

  return (
    <VStack gap="4" className={className}>
      {items.map((item) => (
        <AdvertiseCard key={item.ulid} item={item} name={channelName} label={t('advertise.channelLabel')} />
      ))}
      {globalItems.map((item) => (
        <AdvertiseCard key={item.ulid} item={item} name={item.author?.nickname} label={t('advertise.globalLabel')} />
      ))}
    </VStack>
  )
}
