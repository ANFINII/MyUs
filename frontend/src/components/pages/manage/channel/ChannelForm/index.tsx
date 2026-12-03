import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ChannelIn } from 'api/schema/channel'
import Alert from 'components/parts/Alert'
import Input from 'components/parts/Input'
import Textarea from 'components/parts/Input/Textarea'
import VStack from 'components/parts/Stack/Vertical'
import AvatarInput from 'components/widgets/AvatarInput'
import style from './ChannelForm.module.scss'

interface Props {
  title: string
  message: string
  values: ChannelIn
  avatarUrl: string
  error?: string
  button: React.ReactNode
  children?: React.ReactNode
  onAvatar: (file: File) => void
  onInput: (e: ChangeEvent<HTMLInputElement>) => void
  onText: (e: ChangeEvent<HTMLTextAreaElement>) => void
}

export default function ChannelForm(props: Props): React.JSX.Element {
  const { title, message, values, avatarUrl, error, button, children, onAvatar, onInput, onText } = props

  const { t } = useTranslation()

  return (
    <article className={style.channel}>
      <div className={style.form}>
        <div className={style.header}>
          <h1 className={style.title}>{title}</h1>
          {button}
        </div>
        <div className={style.message}>
          {message && (
            <Alert type="error" isPlain className={style.error}>
              {message}
            </Alert>
          )}
        </div>

        <VStack gap="8">
          <VStack gap="4" align="center">
            <p>{t('setting.channelCreate.avatar')}</p>
            <AvatarInput src={avatarUrl} onChange={onAvatar} />
          </VStack>
          <Input name="name" placeholder={t('setting.channelCreate.name')} value={values.name} maxLength={50} required error={error} onChange={onInput} />
          <Textarea name="description" placeholder={t('setting.channelCreate.description')} defaultValue={values.description} onChange={onText} />
          {children}
        </VStack>
      </div>
    </article>
  )
}
