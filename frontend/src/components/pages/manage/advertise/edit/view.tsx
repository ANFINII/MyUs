import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { postAdvertiseCancel, putAdvertise } from 'api/internal/advertise'
import { getPaymentAdPrice, postPaymentAdCheckout } from 'api/internal/payment'
import { AdvertiseOut, AdvertiseUpdateIn } from 'api/schema/advertise'
import { MoneyOut } from 'api/schema/payment'
import { regionList } from 'utils/constants/address'
import { AdFormat, AdGender, AdStatus, AdType, AgeGroup, Fetch, FetchError, Region } from 'utils/constants/enum'
import { AD_AGES, AD_AGE_KEYS, AD_FORMAT_KEYS, AD_GENDER_KEYS, AD_VIDEO_KEYS, adFormat, isAdVideoLong } from 'utils/functions/advertise'
import { videoDuration } from 'utils/functions/file'
import { usePayment } from 'components/hooks/usePayment'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import DateSelect from 'components/parts/Input/DateSelect'
import InputFile from 'components/parts/Input/File'
import Select from 'components/parts/Input/Select'
import Textarea from 'components/parts/Input/Textarea'
import ToggleField from 'components/parts/Input/ToggleField'
import Modal from 'components/parts/Modal'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PurchaseModal from 'components/widgets/PurchaseModal'
import CheckGroup from '../CheckGroup'
import PriceSummary from '../PriceSummary'
import TypeSelect from '../TypeSelect'

interface Props {
  data: AdvertiseOut
}

export default function ManageAdvertiseEdit(props: Props): React.JSX.Element {
  const { data } = props
  const { title, url, content, type, format, gender, status, price, weeks, isPublished, endsOn, regions, ages } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { loading, handleLoading, handlePayment } = usePayment()
  const { handleToast } = useToast()
  const { error, validate } = useRequired()
  const [isVideoLong, setIsVideoLong] = useState<boolean>(false)
  const [isCancelModal, setIsCancelModal] = useState<boolean>(false)
  const [isPayModal, setIsPayModal] = useState<boolean>(false)
  const [isCanceling, setIsCanceling] = useState<boolean>(false)
  const [estimateFormat, setEstimateFormat] = useState<AdFormat>(format)
  const [estimate, setEstimate] = useState<MoneyOut>(price)
  const [values, setValues] = useState<AdvertiseUpdateIn>({ title, url, content, gender, isPublished, endsOn, regions, ages })

  const isAll = type === AdType.All
  const isPending = status === AdStatus.Pending
  const isUnpaidCanceled = status === AdStatus.Canceled && !endsOn

  const regionOptions = regionList.map((r) => ({ label: t(`region.${r.key}`), value: r.value }))
  const genderOptions = Object.values(AdGender).map((gender) => ({ label: t(AD_GENDER_KEYS[gender]), value: gender }))
  const ageOptions = AD_AGES.map((age) => ({ label: t(AD_AGE_KEYS[age]), value: age }))

  const handleBack = () => router.push('/manage/advertise')
  const handleCancelModal = () => setIsCancelModal(!isCancelModal)
  const handlePayModal = () => setIsPayModal(!isPayModal)
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleImage = (file: File) => setValues({ ...values, image: file })
  const handleEndsOn = (endsOn: Date) => setValues({ ...values, endsOn })

  const handlePrice = async (format: AdFormat, regions: Region[]) => {
    const ret = await getPaymentAdPrice({ weeks, format, regions })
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

  const handleGender = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, gender: e.target.value as AdGender })
  const handleAges = (ages: AgeGroup[]) => setValues({ ...values, ages })

  const handleVideo = async (file: File) => {
    setValues((prev) => ({ ...prev, video: file }))
    const duration = await videoDuration(file)
    const isLong = isAdVideoLong(type, duration)
    setIsVideoLong(isLong)
    if (!isPending || isLong) return
    const nextFormat = adFormat(duration)
    setEstimateFormat(nextFormat)
    await handlePrice(nextFormat, values.regions)
  }

  const handleSave = async (): Promise<boolean> => {
    const { title, url, content, endsOn } = values
    if (!validate(isAll ? { title, url, content } : { title, url, content, endsOn })) return false
    if (isVideoLong) {
      handleToast('error.adVideoTooLong', true)
      return false
    }
    const ret = await putAdvertise(data.ulid, { ...values, endsOn: isAll ? undefined : endsOn })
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
      setIsPayModal(false)
      return
    }
    await handlePayment((locale) => postPaymentAdCheckout({ advertiseUlid: data.ulid, locale }))
  }

  const handleCancel = async () => {
    setIsCanceling(true)
    const ret = await postAdvertiseCancel(data.ulid)
    setIsCanceling(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    setIsCancelModal(false)
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAdvertiseAll })
  }

  const handleForm = async () => {
    handleLoading(true)
    const isSaved = await handleSave()
    handleLoading(false)
    if (isSaved) handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      {isPending && <Button name={t('action.apply')} color="purple" size="s" onClick={handlePayModal} />}
      {isPending && <Button name={t('manage.advertise.cancelApply')} color="red" size="s" disabled={loading} onClick={handleCancelModal} />}
      <Button name={t('action.save')} color="green" size="s" loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Advertise" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <TypeSelect type={type} />
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <Input label={t('manage.form.title')} value={values.title} name="title" error={error} maxLength={100} required onChange={handleInput} />
          <Input label={t('manage.form.url')} value={values.url} type="url" name="url" error={error} maxLength={500} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} value={values.content} name="content" error={error} required onChange={handleText} />
          <InputFile label={t('manage.form.image')} accept="image/*" onChange={handleImage} />
          <InputFile label={t(AD_VIDEO_KEYS[type])} accept="video/*" error={isVideoLong ? t('error.adVideoTooLong') : undefined} onChange={handleVideo} />
          {isAll ? (
            <>
              <CheckGroup label={t('manage.advertise.regions')} note={t('manage.advertise.regionNote')} options={regionOptions} values={values.regions} onChange={handleRegions} />
              <Select label={t('manage.advertise.gender')} value={values.gender} name="gender" options={genderOptions} full onChange={handleGender} />
              <CheckGroup label={t('manage.advertise.ages')} note={t('manage.advertise.targetNote')} options={ageOptions} values={values.ages} onChange={handleAges} />
              {!isUnpaidCanceled && <PriceSummary
                weeks={weeks}
                format={estimateFormat}
                totalLabel={isPending ? t('manage.advertise.total') : t('manage.advertise.paid')}
                total={estimate}
                notes={isPending ? [t('manage.advertise.pendingNote'), t('manage.advertise.budgetNote'), t('manage.advertise.onceNote'), t('manage.advertise.refundNote')] : [t('manage.advertise.budgetNote'), t('error.adFormatExceeded'), t('error.adRegionsExceeded'), t('manage.advertise.refundNote')]}
              />}
            </>
          ) : (
            <DateSelect label={t('manage.form.displayPeriod')} value={values.endsOn} mode="future" error={error} required onChange={handleEndsOn} />
          )}
        </VStack>
      </form>
      {isPending && isAll && (
        <PurchaseModal
          open={isPayModal}
          onClose={handlePayModal}
          kind="advertise"
          title={values.title}
          thumbnail={data.image}
          name={t('purchase.advertise.name')}
          labels={[t(AD_FORMAT_KEYS[estimateFormat])]}
          rows={[
            { label: t('manage.advertise.weeks'), value: t('manage.advertise.weeksOption', { count: weeks }) },
          ]}
          price={estimate}
          action={{ name: t('action.apply'), color: 'purple', loading, onClick: handlePay }}
        />
      )}
      <Modal
        open={isCancelModal}
        onClose={handleCancelModal}
        title={t('manage.advertise.cancelApply')}
        actions={[
          { name: t('manage.advertise.cancelApply'), color: 'red', loading: isCanceling, onClick: handleCancel },
          { name: t('status.back'), color: 'white', disabled: isCanceling, onClick: handleCancelModal },
        ]}
        size="s"
      >
        <p>{t('manage.advertise.cancelApplyNote')}</p>
      </Modal>
    </Main>
  )
}
