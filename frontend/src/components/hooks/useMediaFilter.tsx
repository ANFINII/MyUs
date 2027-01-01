import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { categoriesQuery } from 'lib/query/options'
import { FilterItem } from 'types/internal/common'
import { MediaPeriod, MediaSort } from 'utils/constants/enum'
import { categoryName } from 'utils/functions/media/common'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'

export function useMediaFilter(sorts: MediaSort[], isSale: boolean): FilterItem[] {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { data: categories = [] } = useQuery(categoriesQuery())

  const all = { label: t('filter.all'), value: '' }
  const sortOptions = sorts.map((sort) => ({ label: t(`sort.${sort}`), value: sort }))
  const periodOptions = [all, ...Object.values(MediaPeriod).map((period) => ({ label: t(`filter.period.${period}`), value: period }))]
  const categoryOptions = [all, ...categories.map((c) => ({ label: categoryName(c, i18n.language), value: c.ulid }))]
  const channelOptions = [all, { label: t('filter.subscribed'), value: 'true' }]
  const saleOptions = [all, { label: t('filter.free'), value: 'false' }, { label: t('filter.paid'), value: 'true' }]
  const limitOptions = [all, { label: t('mediaDetail.everyone'), value: 'false' }, { label: t('membership.limited'), value: 'true' }]

  const channelValue = user.isActive ? String(router.query.subscribed ?? '') : ''
  const saleItem = { key: 'paid', label: t('filter.sale'), value: String(router.query.paid ?? ''), options: saleOptions }

  return [
    { key: 'sort', label: t('action.sort'), value: String(router.query.sort ?? sorts[0]), options: sortOptions },
    { key: 'period', label: t('filter.publishedAt'), value: String(router.query.period ?? ''), options: periodOptions },
    { key: 'category', label: t('manage.form.category'), value: String(router.query.category ?? ''), options: categoryOptions },
    { key: 'subscribed', label: t('manage.table.channel'), value: channelValue, options: channelOptions, disabled: !user.isActive },
    ...(isSale ? [saleItem] : []),
    { key: 'limited', label: t('filter.publishScope'), value: String(router.query.limited ?? ''), options: limitOptions },
  ]
}
