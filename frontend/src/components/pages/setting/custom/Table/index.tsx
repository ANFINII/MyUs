import { useTranslation } from 'react-i18next'
import { UserCustomOut } from 'api/schema/user/setting'
import { AudioBarColor, BarColor, PlayerColor } from 'utils/constants/enum'
import { audioBarColorMap, barColorMap, playerColorMap } from 'utils/constants/map'
import { hasPlanFeature } from 'utils/functions/user'
import ColorSelect from 'components/parts/Input/ColorSelect'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import style from '../../Setting.module.scss'

interface Props {
  values: UserCustomOut
  children: React.ReactNode
  onChange?: (values: Partial<UserCustomOut>) => void
}

export default function SettingCustomTable(props: Props): React.JSX.Element {
  const { values, children, onChange } = props

  const { t } = useTranslation()

  const isEdit = !!onChange
  const isAdHideable = isEdit && hasPlanFeature(values.plan, 'hideGlobalAds')
  const barColorOptions = Object.values(BarColor).map((color) => ({ value: color, label: t(`setting.custom.barColors.${color}`), color: barColorMap[color] }))
  const audioBarColorOptions = Object.values(AudioBarColor).map((color) => ({ value: color, label: t(`setting.custom.audioBarColors.${color}`), color: audioBarColorMap[color] }))
  const playerColorOptions = Object.values(PlayerColor).map((color) => ({ value: color, label: t(`setting.custom.playerColors.${color}`), color: playerColorMap[color] }))

  const handleAdShown = () => onChange?.({ isAdShown: !values.isAdShown })
  const handleSearchTagShown = () => onChange?.({ isSearchTagShown: !values.isSearchTagShown })
  const handleHistorySaved = () => onChange?.({ isHistorySaved: !values.isHistorySaved })
  const handleBarColor = (barColor: BarColor) => onChange?.({ barColor })
  const handleAudioBarColor = (audioBarColor: AudioBarColor) => onChange?.({ audioBarColor })
  const handlePlayerColor = (playerColor: PlayerColor) => onChange?.({ playerColor })

  return (
    <Table>
      <TableRow label={t('setting.custom.title')} isIndent>
        {t('setting.custom.description')}
      </TableRow>
      <TableRow label={t('setting.custom.advertise')} isIndent>
        <HStack gap="6">
          <Toggle isActive={values.isAdShown} disable={!isAdHideable} onClick={isAdHideable ? handleAdShown : undefined} />
          <span>{t('setting.custom.advertiseDescription')}</span>
        </HStack>
      </TableRow>
      <TableRow label={t('setting.custom.searchTag')} isIndent>
        <HStack gap="6">
          <Toggle isActive={values.isSearchTagShown} disable={!isEdit} onClick={handleSearchTagShown} />
          <span>{t('setting.custom.searchTagDescription')}</span>
        </HStack>
      </TableRow>
      <TableRow label={t('setting.custom.historyRecord')} isIndent>
        <HStack gap="6">
          <Toggle isActive={values.isHistorySaved} disable={!isEdit} onClick={handleHistorySaved} />
          <span>{t('setting.custom.historyRecordDescription')}</span>
        </HStack>
      </TableRow>
      <TableRow label={t('setting.custom.barColor')} isIndent>
        <ColorSelect options={barColorOptions} value={values.barColor} disable={!isEdit} className={style.color_select} onChange={handleBarColor} />
      </TableRow>
      <TableRow label={t('setting.custom.audioBarColor')} isIndent>
        <ColorSelect options={audioBarColorOptions} value={values.audioBarColor} disable={!isEdit} className={style.color_select} onChange={handleAudioBarColor} />
      </TableRow>
      <TableRow label={t('setting.custom.playerColor')} isIndent>
        <ColorSelect options={playerColorOptions} value={values.playerColor} disable={!isEdit} className={style.color_select} onChange={handlePlayerColor} />
      </TableRow>
      <TableRow label={t('setting.custom.ai')} isIndent>
        {children}
      </TableRow>
    </Table>
  )
}
