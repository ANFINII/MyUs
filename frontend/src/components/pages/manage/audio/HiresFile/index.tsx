import { useTranslation } from 'react-i18next'
import { HiresOut } from 'api/schema/media'
import { hiresLabel } from 'utils/functions/media/audio'
import InputFile from 'components/parts/Input/File'
import VStack from 'components/parts/Stack/Vertical'
import style from './HiresFile.module.scss'

interface Props {
  file?: File
  hires?: HiresOut
  onChange: (file: File) => void
}

export default function HiresFile(props: Props): React.JSX.Element {
  const { file, hires, onChange } = props

  const { t } = useTranslation()

  return (
    <VStack gap="4">
      <InputFile label={t('manage.hires.file')} accept=".flac,audio/flac" file={file} onChange={onChange} />
      <p className={style.hires_note}>{hires ? hiresLabel(hires) : t('manage.hires.fileHint')}</p>
    </VStack>
  )
}
