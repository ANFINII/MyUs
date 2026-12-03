import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putChannel, putChannelArchive } from 'api/internal/channel'
import { ChannelIn, ChannelOut } from 'api/schema/channel'
import { PaymentMembershipOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { formatPrice } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import InputFile from 'components/parts/Input/File'
import Textarea from 'components/parts/Input/Textarea'
import ToggleCard from 'components/parts/Input/ToggleCard'
import Modal from 'components/parts/Modal'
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
  const [isMembershipModal, setIsMembershipModal] = useState<boolean>(false)
  const [isArchiveModal, setIsArchiveModal] = useState<boolean>(false)

  const price = membership.price
  const isArchived = !!channel.archivedAt

  const handleBack = () => router.push('/manage/channel')
  const handleMembershipModal = () => setIsMembershipModal(!isMembershipModal)
  const handleArchiveModal = () => setIsArchiveModal(!isArchiveModal)
  const handleAvatar = (file: File) => setValues({ ...values, avatarFile: file })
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

  const handleArchive = async () => {
    handleLoading(true)
    const ret = await putChannelArchive(channel.ulid, { isArchived: !isArchived })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    setIsArchiveModal(false)
    await queryClient.invalidateQueries({ queryKey: queryKeys.channels })
    handleToast(t(isArchived ? 'manage.channel.unarchived' : 'manage.channel.archived'), false)
  }

  const handleArchiveToggle = () => (isArchived ? handleArchive() : handleArchiveModal())

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('action.save')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  const archive = { name: t('manage.channel.archive'), color: 'red' as const, loading, onClick: handleArchive }
  const cancel = { name: t('action.cancel'), color: 'white' as const, onClick: handleArchiveModal }

  return (
    <Main title="Channel" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <ToggleCard label={t('manage.channel.archivedStatus')} isActive={isArchived} disable={channel.isDefault} onClick={channel.isDefault ? undefined : handleArchiveToggle} />
          {channel.isDefault && <p className={editStyle.hint}>{t('manage.channel.archiveDefault')}</p>}
          <Input label={t('setting.channelCreate.name')} name="name" value={values.name} maxLength={50} required error={error} onChange={handleInput} />
          <Textarea label={t('setting.channelCreate.description')} name="description" className={style.content} defaultValue={values.description} onChange={handleText} />
          <InputFile label={t('setting.channelCreate.avatar')} accept="image/*" onChange={handleAvatar} />
          <div className={editStyle.member}>
            <span>{t('setting.mypage.membership')}</span>
            <HStack gap="8">
              <span>{price ? t('setting.mypage.membershipPrice', { price: formatPrice(price.amount, price.currency, i18n.language) }) : t('setting.mypage.membershipNone')}</span>
              <Button color="white" size="s" name={price ? t('action.edit') : t('setting.mypage.membershipCreate')} onClick={handleMembershipModal} />
            </HStack>
          </div>
        </VStack>
      </form>
      <MembershipModal open={isMembershipModal} onClose={handleMembershipModal} channelUlid={channel.ulid} plan={plan} />
      <Modal open={isArchiveModal} onClose={handleArchiveModal} title={t('manage.channel.archive')} size="s" actions={[archive, cancel]}>
        <p>{t('manage.channel.archiveConfirm', { name: channel.name })}</p>
      </Modal>
    </Main>
  )
}
