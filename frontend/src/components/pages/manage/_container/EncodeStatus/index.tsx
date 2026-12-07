import { useTranslation } from 'react-i18next'
import { EncodeStatus } from 'utils/constants/enum'
import Badge from 'components/parts/Badge'

interface Props {
  status: EncodeStatus
}

export default function ManageEncodeStatus(props: Props): React.JSX.Element {
  const { status } = props

  const { t } = useTranslation()

  return (
    <>
      {status === EncodeStatus.Failed && <Badge type="error">{t('manage.encode.failed')}</Badge>}
      {status === EncodeStatus.LowBitRate && <Badge type="error">{t('manage.encode.lowBitRate')}</Badge>}
      {status === EncodeStatus.Encoding && <Badge type="warning">{t('manage.encode.encoding')}</Badge>}
      {status === EncodeStatus.Upgrading && <Badge type="warning">{t('manage.encode.upgrading')}</Badge>}
      {status === EncodeStatus.Done && <Badge type="success">{t('manage.encode.done')}</Badge>}
    </>
  )
}
