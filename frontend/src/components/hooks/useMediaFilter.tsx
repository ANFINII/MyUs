import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { categoriesQuery } from 'lib/query/options'
import { FilterItem } from 'types/internal/common'
import { ChannelOut } from 'api/schema/channel'
import { MediaPeriod, MediaSort } from 'utils/constants/enum'
import { selectFilter, sortFilter } from 'utils/functions/common'
import { categoryName } from 'utils/functions/media/common'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'

interface OutProps {
  category: FilterItem
  limited: FilterItem
}

function useCommonFilter(): OutProps {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { data: categories = [] } = useQuery(categoriesQuery())

  const categoryOptions = categories.map((c) => ({ label: categoryName(c, i18n.language), value: c.ulid }))

  const limitOptions = [
    { label: t('mediaDetail.everyone'), value: 'false' },
    { label: t('membership.limited'), value: 'true' },
  ]

  return {
    category: selectFilter(t, 'category', t('manage.form.category'), router.query.category, categoryOptions),
    limited: selectFilter(t, 'limited', t('filter.publishScope'), router.query.limited, limitOptions),
  }
}

export function useMediaFilter(sorts: MediaSort[], isSale: boolean): FilterItem[] {
  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { category, limited } = useCommonFilter()

  const periodOptions = Object.values(MediaPeriod).map((period) => ({ label: t(`filter.period.${period}`), value: period }))
  const channelOptions = [{ label: t('filter.subscribed'), value: 'true' }]

  const saleOptions = [
    { label: t('filter.free'), value: 'false' },
    { label: t('filter.paid'), value: 'true' },
  ]

  return [
    sortFilter(t, String(router.query.sort ?? sorts[0]), sorts),
    selectFilter(t, 'period', t('filter.publishedAt'), router.query.period, periodOptions),
    category,
    { ...selectFilter(t, 'subscribed', t('manage.table.channel'), user.isActive ? router.query.subscribed : '', channelOptions), disabled: !user.isActive },
    ...(isSale ? [selectFilter(t, 'paid', t('filter.sale'), router.query.paid, saleOptions)] : []),
    limited,
  ]
}

export function useManageMediaFilter(channels: ChannelOut[]): FilterItem[] {
  const router = useRouter()
  const { t } = useTranslation()
  const { category, limited } = useCommonFilter()

  const channelUlid = String(router.query.channel ?? '') || channels[0]!.ulid
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))

  const publishOptions = [
    { label: t('filter.public'), value: 'true' },
    { label: t('filter.private'), value: 'false' },
  ]

  return [
    { key: 'channel', label: t('manage.table.channel'), value: channelUlid, options: channelOptions },
    selectFilter(t, 'published', t('filter.publishStatus'), router.query.published, publishOptions),
    limited,
    category,
  ]
}
