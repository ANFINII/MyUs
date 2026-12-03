import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putChannel } from 'api/internal/channel'
import { ChannelIn, ChannelOut } from 'api/schema/channel'
import { PaymentMembershipOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { previewUrl } from 'utils/functions/file'
import { formatPrice } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Avatar from 'components/parts/Avatar'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import InputFile from 'components/parts/Input/File'
import Textarea from 'components/parts/Input/Textarea'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import editStyle from './ChannelEdit.module.scss'
import style from '../../Form.module.scss'
import MembershipModal from '../MembershipModal'

interface Props {
  channel: ChannelOut
  membership: PaymentMembershipOut
  plan: string
}

export default function ChannelEdit(props: Props): React.JSX.Element {
  const { channel, membership, plan } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [values, setValues] = useState<ChannelIn>({ name: channel.name, description: channel.description })
  const [avatarPreview, setAvatarPreview] = useState<string>()
  const [isMembershipModal, setIsMembershipModal] = useState<boolean>(false)

  const price = membership.price

  const handleBack = () => router.push('/manage/channel')
  const handleMembershipModal = () => setIsMembershipModal(!isMembershipModal)
  const handleAvatar = (file: File) => {
    setValues({ ...values, avatarFile: file })
    setAvatarPreview(previewUrl(file, avatarPreview))
  }
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleForm = async () => {
    if (loading) return
    const { name } = values
    if (!validate({ name })) return
    handleLoading(true)
    const ret = await putChannel(channel.ulid, values)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.channels })
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('action.save')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Channel" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <div className={editStyle.field}>
            <label className={editStyle.label}>{t('setting.channelCreate.avatar')}</label>
            <HStack gap="8">
              <Avatar src={avatarPreview ?? channel.avatar} title={channel.name} size="48" />
              <InputFile accept="image/*" className={editStyle.file} onChange={handleAvatar} />
            </HStack>
          </div>
          <Input label={t('setting.channelCreate.name')} name="name" value={values.name} maxLength={50} required error={error} onChange={handleInput} />
          <Textarea label={t('setting.channelCreate.description')} name="description" className={style.content} defaultValue={values.description} onChange={handleText} />
          <div className={editStyle.field}>
            <label className={editStyle.label}>{t('setting.mypage.membership')}</label>
            <div className={editStyle.member}>
              <span>{price ? t('setting.mypage.membershipPrice', { price: formatPrice(price.amount, price.currency, i18n.language) }) : t('setting.mypage.membershipNone')}</span>
              <Button color="white" size="s" name={price ? t('action.edit') : t('setting.mypage.membershipCreate')} onClick={handleMembershipModal} />
            </div>
          </div>
        </VStack>
      </form>
      <MembershipModal open={isMembershipModal} onClose={handleMembershipModal} channelUlid={channel.ulid} plan={plan} />
    </Main>
  )
}
