import { useTranslation } from 'react-i18next'
import { UserCustomOut } from 'api/schema/user/setting'
import { AudioBarColor, BarColor, PlayerColor } from 'utils/constants/enum'
import { audioBarColorMap, barColorMap, playerColorMap } from 'utils/constants/map'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import ColorSelect from 'components/parts/Input/ColorSelect'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import style from '../Setting.module.scss'

interface Props {
  userCustom: UserCustomOut
}

export default function SettingCustom(props: Props): React.JSX.Element {
  const { userCustom } = props

  const router = useRouter()
  const { t } = useTranslation()

  const barColorOptions = Object.values(BarColor).map((color) => ({ value: color, label: t(`setting.custom.barColors.${color}`), color: barColorMap[color] }))
  const audioBarColorOptions = Object.values(AudioBarColor).map((color) => ({ value: color, label: t(`setting.custom.audioBarColors.${color}`), color: audioBarColorMap[color] }))
  const playerColorOptions = Object.values(PlayerColor).map((color) => ({ value: color, label: t(`setting.custom.playerColors.${color}`), color: playerColorMap[color] }))
  const handleEdit = () => router.push('/setting/custom/edit')
  const button = <Button color="blue" size="s" name={t('action.edit')} onClick={handleEdit} />

  return (
    <Main title={t('setting.custom.title')} type="table" size="l" button={button}>
      <Table>
        <TableRow isIndent label={t('setting.custom.title')}>
          {t('setting.custom.description')}
        </TableRow>
        <TableRow isIndent label={t('setting.custom.advertise')}>
          <HStack gap="6">
            <Toggle isActive={userCustom.isAdShown} disable />
            <span>{t('setting.custom.advertiseDescription')}</span>
          </HStack>
        </TableRow>
        <TableRow isIndent label={t('setting.custom.searchTag')}>
          <HStack gap="6">
            <Toggle isActive={userCustom.isSearchTagShown} disable />
            <span>{t('setting.custom.searchTagDescription')}</span>
          </HStack>
        </TableRow>
        <TableRow isIndent label={t('setting.custom.historyRecord')}>
          <HStack gap="6">
            <Toggle isActive={userCustom.isHistorySaved} disable />
            <span>{t('setting.custom.historyRecordDescription')}</span>
          </HStack>
        </TableRow>
        <TableRow isIndent label={t('setting.custom.barColor')}>
          <ColorSelect options={barColorOptions} value={userCustom.barColor} disable className={style.color_select} />
        </TableRow>
        <TableRow isIndent label={t('setting.custom.audioBarColor')}>
          <ColorSelect options={audioBarColorOptions} value={userCustom.audioBarColor} disable className={style.color_select} />
        </TableRow>
        <TableRow isIndent label={t('setting.custom.playerColor')}>
          <ColorSelect options={playerColorOptions} value={userCustom.playerColor} disable className={style.color_select} />
        </TableRow>
        <TableRow isIndent label={t('setting.custom.ai')}>
          {userCustom.ais.length > 0
            ? userCustom.ais.map((ai) => `${ai.provider}・${t('setting.custom.aiSuffix', { suffix: ai.keySuffix })}`).join(' / ')
            : t('setting.custom.aiNotConnected')}
        </TableRow>
      </Table>
    </Main>
  )
}
