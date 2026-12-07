import { useTranslation } from 'react-i18next'
import { EncodeStatus } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import style from './EncodeStatus.module.scss'

interface Props {
  status: EncodeStatus
}

export default function ManageEncodeStatus(props: Props): React.JSX.Element {
  const { status } = props

  const { t } = useTranslation()

  return (
    <>
      {status === EncodeStatus.Failed && <span className={cx(style.badge, style.encode_failed)}>{t('manage.encode.failed')}</span>}
      {status === EncodeStatus.LowBitRate && <span className={cx(style.badge, style.encode_failed)}>{t('manage.encode.lowBitRate')}</span>}
      {status === EncodeStatus.Encoding && <span className={cx(style.badge, style.encode_running)}>{t('manage.encode.encoding')}</span>}
      {status === EncodeStatus.Upgrading && <span className={cx(style.badge, style.encode_running)}>{t('manage.encode.upgrading')}</span>}
      {status === EncodeStatus.Done && <span className={cx(style.badge, style.encode_done)}>{t('manage.encode.done')}</span>}
    </>
  )
}
