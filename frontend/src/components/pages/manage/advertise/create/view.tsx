import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postAdvertise } from 'api/internal/advertise'
import { getPaymentAdPrice, postPaymentAdCheckout } from 'api/internal/payment'
import { AdvertiseCreateIn, AdvertiseListOut, AdvertisePriceOut } from 'api/schema/advertise'
import { regionList } from 'utils/constants/address'
import { AdFormat, AdGender, AdType, AgeGroup, FetchError, Region } from 'utils/constants/enum'
import { AD_AGES, AD_AGE_KEYS, AD_FORMAT_KEYS, AD_GENDER_KEYS, AD_LIMIT, AD_PRICE_PARAMS, AD_VIDEO_KEYS, AD_WEEKS, adFormat, isAdVideoLong } from 'utils/functions/advertise'
import { toLocale } from 'utils/functions/convert'
import { previewUrl, videoDuration } from 'utils/functions/file'
import { formatPrice } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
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
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PurchaseModal from 'components/widgets/PurchaseModal'
import CheckGroup from '../CheckGroup'
import PriceSummary from '../PriceSummary'
import TypeSelect from '../TypeSelect'

interface Props {
  advertises: AdvertiseListOut
  price: AdvertisePriceOut
}

export default function AdvertiseCreate(props: Props): React.JSX.Element {
  const { advertises, price } = props

  const isOneLimit = advertises.items.filter((a) => a.type === AdType.One).length >= AD_LIMIT

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [thumbnail, setThumbnail] = useState<string>('')
  const [format, setFormat] = useState<AdFormat>(AdFormat.Image)
  const [duration, setDuration] = useState<number>(0)
  const [estimate, setEstimate] = useState<AdvertisePriceOut>(price)
  const [values, setValues] = useState<AdvertiseCreateIn>({ title: '', url: '', content: '', type: isOneLimit ? AdType.All : AdType.One, gender: AdGender.All, weeks: AD_PRICE_PARAMS.weeks, isPublished: true, regions: AD_PRICE_PARAMS.regions, ages: AD_AGES })

  const isAll = values.type === AdType.All
  const isVideoLong = values.video !== undefined && isAdVideoLong(values.type, duration)
  const weekOptions = AD_WEEKS.map((weeks) => ({ label: t('manage.advertise.weeksOption', { count: weeks }), value: String(weeks) }))

  const regionOptions = regionList.map((r) => ({ label: t(`region.${r.key}`), value: r.value }))
  const genderOptions = Object.values(AdGender).map((gender) => ({ label: t(AD_GENDER_KEYS[gender]), value: gender }))
  const ageOptions = AD_AGES.map((age) => ({ label: t(AD_AGE_KEYS[age]), value: age }))

  const handleBack = () => router.push('/manage/advertise')
  const handleModal = () => setIsModal(!isModal)
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleImage = (file: File) => setValues({ ...values, image: file })
  const handleEndsOn = (endsOn: Date) => setValues({ ...values, endsOn })

  const handlePrice = async (weeks: number, format: AdFormat, regions: Region[]) => {
    const ret = await getPaymentAdPrice({ weeks, format, regions })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    setEstimate(ret.value)
  }

  const handleType = async (type: AdType) => {
    setValues({ ...values, type, endsOn: type === AdType.All ? undefined : values.endsOn })
    if (type === AdType.All && !isAdVideoLong(type, duration)) await handlePrice(values.weeks, format, values.regions)
  }

  const handleWeeks = async (e: ChangeEvent<HTMLSelectElement>) => {
    const weeks = Number(e.target.value)
    setValues({ ...values, weeks })
    await handlePrice(weeks, format, values.regions)
  }

  const handleRegions = async (regions: Region[]) => {
    setValues({ ...values, regions })
    await handlePrice(values.weeks, format, regions)
  }

  const handleGender = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, gender: e.target.value as AdGender })
  const handleAges = (ages: AgeGroup[]) => setValues({ ...values, ages })

  const handleVideo = async (file: File) => {
    setValues((prev) => ({ ...prev, video: file }))
    const nextDuration = await videoDuration(file)
    const nextFormat = adFormat(nextDuration)
    setDuration(nextDuration)
    setFormat(nextFormat)
    if (isAll && !isAdVideoLong(values.type, nextDuration)) await handlePrice(values.weeks, nextFormat, values.regions)
  }

  const handleCreate = async () => {
    handleLoading(true)
    const ret = await postAdvertise(values)
    if (ret.isErr()) {
      handleLoading(false)
      setIsModal(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    if (!isAll) {
      handleLoading(false)
      router.push('/manage/advertise')
      return
    }
    const checkoutRet = await postPaymentAdCheckout({ advertiseUlid: ret.value.ulid, locale: toLocale(router.locale) })
    if (checkoutRet.isErr()) {
      handleLoading(false)
      router.push(`/manage/advertise/${ret.value.ulid}`)
      return
    }
    router.push(checkoutRet.value.url)
  }

  const handleForm = async () => {
    const { title, url, content, endsOn, image } = values
    if (!validate(isAll ? { title, url, content, image } : { title, url, content, image, endsOn })) return
    if (isVideoLong) {
      handleToast('error.adVideoTooLong', true)
      return
    }
    if (isAll) {
      if (image) setThumbnail(previewUrl(image, thumbnail))
      return handleModal()
    }
    await handleCreate()
  }

  const button = (
    <HStack gap="4">
      <Button name={isAll ? t('action.apply') : t('action.create')} color={isAll ? 'purple' : 'green'} size="s" loading={!isAll && loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Advertise" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <TypeSelect type={values.type} weekly={price.weekly} isOneLimit={isOneLimit} onChange={handleType} />
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <Input label={t('manage.form.title')} name="title" error={error} maxLength={100} required onChange={handleInput} />
          <Input label={t('manage.form.url')} type="url" name="url" error={error} maxLength={500} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" error={error} required onChange={handleText} />
          <InputFile label={t('manage.form.image')} accept="image/*" error={error} required onChange={handleImage} />
          <InputFile label={t(AD_VIDEO_KEYS[values.type])} accept="video/*" error={isVideoLong ? t('error.adVideoTooLong') : undefined} onChange={handleVideo} />
          {isAll ? (
            <>
              <CheckGroup label={t('manage.advertise.regions')} note={t('manage.advertise.regionNote')} options={regionOptions} values={values.regions} onChange={handleRegions} />
              <Select label={t('manage.advertise.gender')} value={values.gender} name="gender" options={genderOptions} full onChange={handleGender} />
              <CheckGroup label={t('manage.advertise.ages')} note={t('manage.advertise.targetNote')} options={ageOptions} values={values.ages} onChange={handleAges} />
              <Select label={t('manage.advertise.weeks')} value={String(values.weeks)} name="weeks" options={weekOptions} full onChange={handleWeeks} />
              <PriceSummary
                weeks={values.weeks}
                format={format}
                totalLabel={t('manage.advertise.total')}
                total={estimate.price}
                weekly={estimate.weekly}
                rate={estimate.rate}
                notes={[t('manage.advertise.videoHint'), t('manage.advertise.budgetNote'), t('manage.advertise.tierNote'), t('manage.advertise.payNote'), t('manage.advertise.onceNote'), t('manage.advertise.refundNote')]}
              />
            </>
          ) : (
            <DateSelect label={t('manage.form.displayPeriod')} value={values.endsOn} mode="future" error={error} required onChange={handleEndsOn} />
          )}
        </VStack>
      </form>
      <PurchaseModal
        open={isModal}
        onClose={handleModal}
        kind="advertise"
        title={values.title}
        thumbnail={thumbnail}
        name={t('purchase.advertise.name')}
        labels={[t(AD_FORMAT_KEYS[format])]}
        rows={[
          { label: t('manage.advertise.weekly'), value: formatPrice(estimate.weekly.amount, estimate.weekly.currency, i18n.language) },
          { label: t('manage.advertise.weeks'), value: t('manage.advertise.weeksOption', { count: values.weeks }) },
        ]}
        price={estimate.price}
        action={{ name: t('action.apply'), color: 'purple', loading, onClick: handleCreate }}
      />
    </Main>
  )
}
