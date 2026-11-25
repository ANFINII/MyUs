import { useTranslation } from 'react-i18next'
import { regionList } from 'utils/constants/address'
import { Region } from 'utils/constants/enum'
import CheckBox from 'components/parts/Input/CheckBox'
import style from './RegionSelect.module.scss'

interface Props {
  regions: Region[]
  onChange: (regions: Region[]) => void
}

export default function RegionSelect(props: Props): React.JSX.Element {
  const { regions, onChange } = props

  const { t } = useTranslation()

  const handleRegion = (region: Region) => {
    if (!regions.includes(region)) {
      onChange([...regions, region])
      return
    }
    if (regions.length > 1) onChange(regions.filter((r) => r !== region))
  }

  return (
    <div className={style.box}>
      <p className={style.label}>{t('manage.advertise.regions')}</p>
      <div className={style.items}>
        {regionList.map((r) => (
          <CheckBox key={r.key} label={t(`region.${r.key}`)} id={`advertise_region_${r.key}`} checked={regions.includes(r.value)} onChange={() => handleRegion(r.value)} />
        ))}
      </div>
      <p className={style.note}>{t('manage.advertise.regionNote')}</p>
    </div>
  )
}
