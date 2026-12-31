import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { regionList } from 'utils/constants/address'
import { AdGender, AgeGroup, Region } from 'utils/constants/enum'
import { AD_AGES, AD_AGE_KEYS, AD_GENDER_KEYS } from 'utils/functions/advertise'
import Select from 'components/parts/Input/Select'
import CheckGroup from '../CheckGroup'

interface Props {
  gender: AdGender
  regions: Region[]
  ages: AgeGroup[]
  onRegions: (regions: Region[]) => void
  onGender: (e: ChangeEvent<HTMLSelectElement>) => void
  onAges: (ages: AgeGroup[]) => void
}

export default function TargetSelect(props: Props): React.JSX.Element {
  const { gender, regions, ages, onRegions, onGender, onAges } = props

  const { t } = useTranslation()

  const regionOptions = regionList.map((r) => ({ label: t(`region.${r.key}`), value: r.value }))
  const genderOptions = Object.values(AdGender).map((gender) => ({ label: t(AD_GENDER_KEYS[gender]), value: gender }))
  const ageOptions = AD_AGES.map((age) => ({ label: t(AD_AGE_KEYS[age]), value: age }))

  return (
    <>
      <CheckGroup label={t('manage.advertise.regions')} note={t('manage.advertise.regionNote')} options={regionOptions} values={regions} onChange={onRegions} />
      <Select label={t('manage.advertise.gender')} value={gender} name="gender" options={genderOptions} full onChange={onGender} />
      <CheckGroup label={t('manage.advertise.ages')} note={t('manage.advertise.targetNote')} options={ageOptions} values={ages} onChange={onAges} />
    </>
  )
}
