import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { Advertise, AdvertiseUpdateIn } from 'types/internal/advertise'
import { Money } from 'types/internal/payment'
import { putManageAdvertise } from 'api/internal/manage/update'
import { getPaymentAdvertisePrice, postPaymentAdvertiseCancel, postPaymentAdvertiseCheckout } from 'api/internal/payment'
import { AdvertiseFormat, AdvertiseStatus, AdvertiseType, Fetch, FetchError, Region } from 'utils/constants/enum'
import { advertiseFormat, advertiseRefund, isAdvertiseVideoLong } from 'utils/functions/advertise'
import { toLocale } from 'utils/functions/convert'
import { datetimeLocal } from 'utils/functions/datetime'
import { videoDuration } from 'utils/functions/file'
import { formatPrice } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import DatePicker from 'components/parts/Input/DatePicker'
import InputFile from 'components/parts/Input/File'
import Textarea from 'components/parts/Input/Textarea'
import ToggleCard from 'components/parts/Input/ToggleCard'
import Modal from 'components/parts/Modal'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PriceSummary from '../PriceSummary'
import RegionSelect from '../RegionSelect'
import TypeSelect from '../TypeSelect'

interface Props {
  data: Advertise
}

export default function ManageAdvertiseEdit(props: Props): React.JSX.Element {
  const { data } = props
  const { title, url, content, isPublished, type, status, format, weeks, regions, price, endsOn } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isVideoLong, setIsVideoLong] = useState<boolean>(false)
  const [estimateFormat, setEstimateFormat] = useState<AdvertiseFormat>(format)
  const [estimate, setEstimate] = useState<Money>(price)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [values, setValues] = useState<AdvertiseUpdateIn>({ title, url, content, isPublished, regions, endsOn })

  const isAll = type === AdvertiseType.All
  const isPending = status === AdvertiseStatus.Pending
  const refund = advertiseRefund(data)

  const handleBack = () => router.push('/manage/advertise')
  const handleModal = () => setIsModal(!isModal)
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleEndsOn = (endsOn: string) => setValues({ ...values, endsOn: new Date(endsOn) })
  const handleImage = (file: File) => setValues({ ...values, image: file })

  const handlePrice = async (format: AdvertiseFormat, regions: Region[]) => {
    const ret = await getPaymentAdvertisePrice({ weeks, format, regions })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    setEstimate(ret.value.price)
  }

  const handleRegions = async (regions: Region[]) => {
    setValues({ ...values, regions })
    if (isPending) await handlePrice(estimateFormat, regions)
  }

  const handleVideo = async (file: File) => {
    setValues((prev) => ({ ...prev, video: file }))
    const duration = await videoDuration(file)
    const isLong = isAdvertiseVideoLong(duration)
    setIsVideoLong(isLong)
    if (!isPending || isLong) return
    const nextFormat = advertiseFormat(duration)
    setEstimateFormat(nextFormat)
    await handlePrice(nextFormat, values.regions)
  }

  const handleSave = async (): Promise<boolean> => {
    const { title, url, content, endsOn } = values
    if (!validate(isAll ? { title, url, content } : { title, url, content, endsOn })) return false
    if (isVideoLong) {
      handleToast('error.advertiseVideoLength', true)
      return false
    }
    const ret = await putManageAdvertise(data.ulid, { ...values, endsOn: isAll ? undefined : endsOn })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return false
    }
    return true
  }

  const handlePay = async () => {
    handleLoading(true)
    const isSaved = await handleSave()
    if (!isSaved) {
      handleLoading(false)
      return
    }
    const ret = await postPaymentAdvertiseCheckout({ advertiseUlid: data.ulid, locale: toLocale(router.locale) })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const handleCancel = async () => {
    handleLoading(true)
    const ret = await postPaymentAdvertiseCancel({ advertiseUlid: data.ulid })
    handleLoading(false)
    if (ret.isErr()) {
      handleModal()
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAdvertiseAll })
    router.push('/manage/advertise')
  }

  const handleForm = async () => {
    handleLoading(true)
    const isSaved = await handleSave()
    handleLoading(false)
    if (isSaved) handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      {isPending && <Button color="green" size="s" name={t('manage.advertise.payShort')} loading={loading} onClick={handlePay} />}
      {refund && <Button color="red" size="s" name={t('manage.advertise.cancel')} loading={loading} onClick={handleModal} />}
      <Button color="green" size="s" name={t('manage.button.save')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Advertise" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <TypeSelect type={type} />
          <ToggleCard label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <Input label={t('manage.form.title')} name="title" maxLength={100} value={values.title} required error={error} onChange={handleInput} />
          <Input label={t('manage.form.url')} name="url" type="url" maxLength={500} value={values.url} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" value={values.content} required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.image')} accept="image/*" required error={error} onChange={handleImage} />
          <InputFile label={t('manage.advertise.video')} accept="video/*" error={isVideoLong ? t('error.advertiseVideoLength') : undefined} onChange={handleVideo} />
          {isAll ? (
            <>
              <RegionSelect regions={values.regions} onChange={handleRegions} />
              <PriceSummary
                weeks={weeks}
                format={estimateFormat}
                totalLabel={isPending ? t('manage.advertise.total') : t('manage.advertise.paid')}
                total={estimate}
                notes={isPending ? [t('manage.advertise.pendingNote')] : [t('error.advertiseFormatExceeded'), t('error.advertiseRegionsExceeded'), t('manage.advertise.cancelNote')]}
              />
            </>
          ) : (
            <DatePicker label={t('manage.form.displayPeriod')} name="endsOn" value={values.endsOn ? datetimeLocal(values.endsOn).slice(0, 10) : ''} required error={error} onChange={handleEndsOn} />
          )}
        </VStack>
      </form>
      {refund && (
        <Modal
          open={isModal}
          onClose={handleModal}
          title={t('manage.advertise.cancel')}
          actions={[
            { name: t('manage.advertise.cancel'), color: 'red', loading, onClick: handleCancel },
            { name: t('status.back'), color: 'white', onClick: handleModal },
          ]}
        >
          <div>{t('manage.advertise.cancelConfirm', { price: formatPrice(refund.amount, refund.currency, i18n.language) })}</div>
        </Modal>
      )}
    </Main>
  )
}
