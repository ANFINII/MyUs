import { useTranslation } from 'react-i18next'
import { Category } from 'types/internal/category'
import { regionList } from 'utils/constants/address'
import { Region } from 'utils/constants/enum'
import CheckBox from 'components/parts/Input/CheckBox'
import style from './TargetSelect.module.scss'

interface Props {
  categories: Category[]
  categoryUlids: string[]
  regions: Region[]
  onCategories: (categoryUlids: string[]) => void
  onRegions: (regions: Region[]) => void
}

export default function TargetSelect(props: Props): React.JSX.Element {
  const { categories, categoryUlids, regions, onCategories, onRegions } = props

  const { t } = useTranslation()

  const handleCategory = (ulid: string) => onCategories(categoryUlids.includes(ulid) ? categoryUlids.filter((u) => u !== ulid) : [...categoryUlids, ulid])
  const handleRegion = (region: Region) => onRegions(regions.includes(region) ? regions.filter((r) => r !== region) : [...regions, region])

  return (
    <div className={style.box}>
      <p className={style.label}>{t('manage.advertise.categories')}</p>
      <div className={style.items}>
        {categories.map((c) => (
          <CheckBox key={c.ulid} label={c.jpName} id={`advertise_category_${c.ulid}`} checked={categoryUlids.includes(c.ulid)} onChange={() => handleCategory(c.ulid)} />
        ))}
      </div>
      <p className={style.label}>{t('manage.advertise.regions')}</p>
      <div className={style.items}>
        {regionList.map((r) => (
          <CheckBox key={r.key} label={t(`region.${r.key}`)} id={`advertise_region_${r.key}`} checked={regions.includes(r.value)} onChange={() => handleRegion(r.value)} />
        ))}
      </div>
      <p className={style.note}>{t('manage.advertise.targetNote')}</p>
    </div>
  )
}
