import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChannelIn } from 'api/schema/channel/channel'
import { previewUrl } from 'utils/functions/file'
import Avatar from 'components/parts/Avatar'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import InputFile from 'components/parts/Input/File'
import Textarea from 'components/parts/Input/Textarea'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from './ChannelForm.module.scss'
import formStyle from '../../Form.module.scss'

interface Membership {
  price: string
  action: string
  onClick: () => void
}

interface Props {
  values: ChannelIn
  avatar: string
  error?: string
  membership?: Membership
  onChange: (values: ChannelIn) => void
}

export default function ChannelForm(props: Props): React.JSX.Element {
  const { values, avatar, error, membership, onChange } = props

  const { t } = useTranslation()
  const [avatarPreview, setAvatarPreview] = useState<string>()

  const handleAvatar = (file: File) => {
    onChange({ ...values, avatarFile: file })
    setAvatarPreview(previewUrl(file, avatarPreview))
  }
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => onChange({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => onChange({ ...values, [e.target.name]: e.target.value })

  return (
    <form method="POST" action="">
      <VStack gap="8">
        <div className={style.field}>
          <label className={style.label}>{t('setting.channelCreate.avatar')}</label>
          <HStack gap="8">
            <Avatar src={avatarPreview ?? avatar} title={values.name} size="48" color="grey" />
            <InputFile accept="image/*" className={style.file} onChange={handleAvatar} />
          </HStack>
        </div>
        <Input label={t('setting.channelCreate.name')} name="name" value={values.name} maxLength={50} required error={error} onChange={handleInput} />
        <Textarea label={t('setting.channelCreate.description')} name="description" className={formStyle.content} defaultValue={values.description} onChange={handleText} />
        {membership && (
          <div className={style.field}>
            <label className={style.label}>{t('setting.mypage.membership')}</label>
            <div className={style.member}>
              <span>{membership.price}</span>
              <Button color="white" size="s" name={membership.action} onClick={membership.onClick} />
            </div>
          </div>
        )}
      </VStack>
    </form>
  )
}
