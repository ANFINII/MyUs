import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChannelIn } from 'api/schema/channel'
import { previewUrl } from 'utils/functions/file'
import { IMAGE_ACCEPT } from 'utils/functions/media/common'
import Avatar from 'components/parts/Avatar'
import Input from 'components/parts/Input'
import InputAction from 'components/parts/Input/Action'
import InputFile from 'components/parts/Input/File'
import Textarea from 'components/parts/Input/Textarea'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from './ChannelForm.module.scss'

interface Membership {
  price: string
  action: string
  isActive: boolean
  onClick: () => void
}

interface Props {
  values: ChannelIn
  avatar: string
  error?: string
  membership?: Membership
  children?: React.ReactNode
  onChange: (values: ChannelIn) => void
}

export default function ChannelForm(props: Props): React.JSX.Element {
  const { values, avatar, error, membership, children, onChange } = props

  const { t } = useTranslation()
  const [avatarPreview, setAvatarPreview] = useState<string>()

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => onChange({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => onChange({ ...values, [e.target.name]: e.target.value })

  const handleAvatar = (file: File) => {
    onChange({ ...values, avatarFile: file })
    setAvatarPreview(previewUrl(file, avatarPreview))
  }

  return (
    <form method="POST" action="">
      <VStack gap="8">
        <div className={style.field}>
          <label className={style.label}>{t('setting.channelCreate.avatar')}</label>
          <HStack gap="8">
            <Avatar src={avatarPreview ?? avatar} title={values.name} size="48" color="grey" />
            <InputFile accept={IMAGE_ACCEPT} className={style.file} onChange={handleAvatar} />
          </HStack>
        </div>
        <Input label={t('setting.channelCreate.name')} value={values.name} name="name" error={error} maxLength={50} required onChange={handleInput} />
        <Textarea label={t('setting.channelCreate.description')} name="description" defaultValue={values.description} maxHeight="m" onChange={handleText} />
        {children}
        {membership && (
          <InputAction label={t('setting.mypage.membership')} value={membership.price} action={membership.action} isActive={membership.isActive} onClick={membership.onClick} />
        )}
      </VStack>
    </form>
  )
}
