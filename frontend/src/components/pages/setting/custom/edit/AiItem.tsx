import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { UserCustomAiOut } from 'api/schema/user/setting'
import { AiProvider } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import Badge from 'components/parts/Badge'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import Radio from 'components/parts/Input/Radio'
import style from './AiItem.module.scss'

interface Props {
  provider: AiProvider
  ai?: UserCustomAiOut
  value: string
  isDefault: boolean
  isDisabled: boolean
  isLoading: boolean
  onKey: (e: ChangeEvent<HTMLInputElement>) => void
  onConnect: () => void
  onDisconnect: () => void
  onDefault: () => void
}

export default function AiItem(props: Props): React.JSX.Element {
  const { provider, ai, value, isDefault, isDisabled, isLoading, onKey, onConnect, onDisconnect, onDefault } = props

  const { t } = useTranslation()

  return (
    <div className={cx(style.item, !ai && style.item_off)}>
      <Radio label={provider} name="aiProvider" value={provider} checked={isDefault} disabled={!ai} className={style.radio} onChange={onDefault} />
      <span className={cx(style.status, ai && style.status_on)}>{ai ? t('setting.custom.aiConnected', { suffix: ai.keySuffix }) : t('setting.custom.aiNotConnected')}</span>
      {isDefault && <Badge label={t('setting.custom.aiDefault')} color="blue" />}
      <span className={style.space} />
      {ai ? (
        <Button name={t('setting.custom.aiDisconnect')} color="white" size="s" loading={isLoading} onClick={onDisconnect} />
      ) : (
        <>
          <Input value={value} type="password" placeholder={t('setting.custom.aiKey')} className={style.key} disabled={isDisabled} onChange={onKey} />
          <Button name={t('setting.custom.aiConnect')} color="purple" size="s" disabled={isDisabled || value.trim() === ''} loading={isLoading} onClick={onConnect} />
        </>
      )}
    </div>
  )
}
