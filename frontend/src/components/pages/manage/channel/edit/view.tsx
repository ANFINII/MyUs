import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putChannel, putChannelArchive } from 'api/internal/channel'
import { ChannelIn, ChannelOut } from 'api/schema/channel'
import { PaymentMembershipOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { previewUrl } from 'utils/functions/file'
import { formatPrice } from 'utils/functions/price'
import { useApiError } from 'components/hooks/useApiError'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import Modal from 'components/parts/Modal'
import HStack from 'components/parts/Stack/Horizontal'
import style from './ChannelEdit.module.scss'
import ChannelForm from '../ChannelForm'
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
  const { message, handleError } = useApiError()
  const [avatarFile, setAvatarFile] = useState<File>()
  const [avatarPreview, setAvatarPreview] = useState<string>()
  const [values, setValues] = useState<ChannelIn>({ name: channel.name, description: channel.description })
  const [isMembershipModal, setIsMembershipModal] = useState<boolean>(false)
  const [isArchiveModal, setIsArchiveModal] = useState<boolean>(false)

  const price = membership.price
  const isArchived = !!channel.archivedAt

  const handleBack = () => router.push('/manage/channel')
  const handleMembershipModal = () => setIsMembershipModal(!isMembershipModal)
  const handleArchiveModal = () => setIsArchiveModal(!isArchiveModal)

  const handleAvatar = (file: File) => {
    setAvatarFile(file)
    setAvatarPreview(previewUrl(file, avatarPreview))
  }

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleSubmit = async () => {
    if (loading) return
    const { name } = values
    if (!validate({ name })) return
    handleLoading(true)
    const ret = await putChannel(channel.ulid, { ...values, avatarFile })
    handleLoading(false)
    if (ret.isErr()) {
      const message = ret.error.message
      handleError(FetchError.Put, message)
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

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('action.save')} loading={loading} onClick={handleSubmit} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  const archive = { name: t('manage.channel.archive'), color: 'red' as const, loading, onClick: handleArchive }
  const cancel = { name: t('action.cancel'), color: 'white' as const, onClick: handleArchiveModal }

  return (
    <Main metaTitle={t('manage.channel.edit')} size="s" isFooter>
      {isArchived && (
        <Alert type="warning" isPlain>
          {t('manage.channel.archivedNotice')}
        </Alert>
      )}
      <ChannelForm
        title={t('manage.channel.edit')}
        message={message}
        values={values}
        avatarUrl={avatarPreview ?? channel.avatar}
        error={error}
        button={button}
        onAvatar={handleAvatar}
        onInput={handleInput}
        onText={handleText}
      >
        <div className={style.member}>
          <span>{t('setting.mypage.membership')}</span>
          <HStack gap="8">
            <span>{price ? t('setting.mypage.membershipPrice', { price: formatPrice(price.amount, price.currency, i18n.language) }) : t('setting.mypage.membershipNone')}</span>
            <Button color="white" size="s" name={price ? t('action.edit') : t('setting.mypage.membershipCreate')} onClick={handleMembershipModal} />
          </HStack>
        </div>
        <div className={style.archive}>
          <p className={style.archive_title}>{isArchived ? t('manage.channel.unarchive') : t('manage.channel.archive')}</p>
          <p className={style.archive_text}>{channel.isDefault ? t('manage.channel.archiveDefault') : isArchived ? t('manage.channel.unarchiveHint') : t('manage.channel.archiveHint')}</p>
          {isArchived ? (
            <Button color="white" size="s" name={t('manage.channel.unarchive')} loading={loading} onClick={handleArchive} />
          ) : (
            <Button color="red" size="s" name={t('manage.channel.archive')} disabled={channel.isDefault} onClick={handleArchiveModal} />
          )}
        </div>
      </ChannelForm>
      <MembershipModal open={isMembershipModal} onClose={handleMembershipModal} channelUlid={channel.ulid} plan={plan} />
      <Modal open={isArchiveModal} onClose={handleArchiveModal} title={t('manage.channel.archive')} size="s" actions={[archive, cancel]}>
        <p>{t('manage.channel.archiveConfirm', { name: channel.name })}</p>
      </Modal>
    </Main>
  )
}
