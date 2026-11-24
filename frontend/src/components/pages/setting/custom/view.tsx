import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { UserCustomOut } from 'types/internal/user'
import { getSettingCustom, putSettingCustom } from 'api/internal/setting'
import { BarColor, Fetch, FetchError, PlayerColor } from 'utils/constants/enum'
import { barColorMap, playerColorMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import style from './Custom.module.scss'

interface Props {
  userCustom: UserCustomOut
}

export default function SettingCustom(props: Props): React.JSX.Element {
  const { userCustom } = props

  const { t } = useTranslation()
  const { updateUser } = useUser()
  const { loading, handleLoading } = useLoading()
  const { toast, handleToast } = useToast()
  const [values, setValues] = useState<UserCustomOut>(userCustom)

  const handlePlayerColor = (playerColor: PlayerColor) => () => setValues((prev) => ({ ...prev, playerColor }))
  const handleBarColor = (barColor: BarColor) => () => setValues((prev) => ({ ...prev, barColor }))
  const handleAdvertise = () => setValues((prev) => ({ ...prev, isAdvertise: !prev.isAdvertise }))

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await putSettingCustom(values)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Put, true)
      return
    }
    await updateUser()
    handleLoading(false)
    handleToast(Fetch.Save, false)
  }

  const handleReset = async () => {
    const ret = await getSettingCustom()
    if (ret.isErr()) return handleToast(FetchError.Get, true)
    setValues(ret.value)
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('setting.button.save')} loading={loading} onClick={handleSubmit} />
      <Button color="blue" size="s" name={t('setting.button.reset')} onClick={handleReset} />
    </HStack>
  )

  return (
    <Main title={t('setting.custom.title')} type="table" size="l" toast={toast} button={button}>
      <Table>
        <TableRow isIndent label={t('setting.custom.title')}>
          {t('setting.custom.description')}
        </TableRow>
        <TableRow isIndent label={t('setting.custom.playerColor')}>
          <div className={style.colors}>
            <div className={style.swatches}>
              {Object.values(PlayerColor).map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={t(`setting.custom.playerColors.${color}`)}
                  title={t(`setting.custom.playerColors.${color}`)}
                  className={cx(style.swatch, values.playerColor === color && style.active)}
                  style={{ background: playerColorMap[color] }}
                  onClick={handlePlayerColor(color)}
                />
              ))}
            </div>
            <span className={style.name}>{t(`setting.custom.playerColors.${values.playerColor}`)}</span>
          </div>
        </TableRow>
        <TableRow isIndent label={t('setting.custom.barColor')}>
          <div className={style.colors}>
            <div className={style.swatches}>
              {Object.values(BarColor).map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={t(`setting.custom.barColors.${color}`)}
                  title={t(`setting.custom.barColors.${color}`)}
                  className={cx(style.swatch, values.barColor === color && style.active)}
                  style={{ background: barColorMap[color] }}
                  onClick={handleBarColor(color)}
                />
              ))}
            </div>
            <span className={style.name}>{t(`setting.custom.barColors.${values.barColor}`)}</span>
          </div>
        </TableRow>
        <TableRow isIndent label={t('setting.custom.advertise')}>
          {values.plan === 'Free' ? <Toggle isActive={values.isAdvertise} disable /> : <Toggle isActive={values.isAdvertise} onClick={handleAdvertise} />}
        </TableRow>
      </Table>
    </Main>
  )
}
