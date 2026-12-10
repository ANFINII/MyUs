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
      {status === EncodeStatus.Failed && <Badge label={t('manage.encode.failed')} color="red" />}
      {status === EncodeStatus.LowBitRate && <Badge label={t('manage.encode.lowBitRate')} color="red" />}
      {status === EncodeStatus.Encoding && <Badge label={t('manage.encode.encoding')} color="orange" />}
      {status === EncodeStatus.Upgrading && <Badge label={t('manage.encode.upgrading')} color="orange" />}
      {status === EncodeStatus.Done && <Badge label={t('manage.encode.done')} color="green" />}
    </>
  )
}
