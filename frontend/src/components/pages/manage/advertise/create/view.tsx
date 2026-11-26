import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { AdvertiseIn, AdvertiseList, AdvertisePrice } from 'types/internal/advertise'
import { postAdvertiseCreate } from 'api/internal/manage/create'
import { getPaymentAdvertisePrice, postPaymentAdvertiseCheckout } from 'api/internal/payment'
import { AdvertiseFormat, AdvertiseType, FetchError, Region } from 'utils/constants/enum'
import { ADVERTISE_LIMIT, ADVERTISE_PRICE_PARAMS, ADVERTISE_WEEKS, advertiseFormat, isAdvertiseVideoLong } from 'utils/functions/advertise'
import { toLocale } from 'utils/functions/convert'
import { datetimeLocal } from 'utils/functions/datetime'
import { videoDuration } from 'utils/functions/file'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import DatePicker from 'components/parts/Input/DatePicker'
import InputFile from 'components/parts/Input/File'
import SelectBox from 'components/parts/Input/SelectBox'
import Textarea from 'components/parts/Input/Textarea'
import ToggleCard from 'components/parts/Input/ToggleCard'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PriceSummary from '../PriceSummary'
import RegionSelect from '../RegionSelect'
import TypeSelect from '../TypeSelect'

interface Props {
  advertises: AdvertiseList
  price: AdvertisePrice
}

export default function AdvertiseCreate(props: Props): React.JSX.Element {
  const { advertises, price } = props

  const isOneLimit = advertises.items.filter((a) => a.type === AdvertiseType.One).length >= ADVERTISE_LIMIT

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [values, setValues] = useState<AdvertiseIn>({ title: '', url: '', content: '', isPublished: true, type: isOneLimit ? AdvertiseType.All : AdvertiseType.One, weeks: ADVERTISE_PRICE_PARAMS.weeks, regions: ADVERTISE_PRICE_PARAMS.regions })
  const [format, setFormat] = useState<AdvertiseFormat>(AdvertiseFormat.Image)
  const [duration, setDuration] = useState<number>(0)
  const [estimate, setEstimate] = useState<AdvertisePrice>(price)

  const isAll = values.type === AdvertiseType.All
  const isVideoLong = values.video !== undefined && isAdvertiseVideoLong(duration)
  const weekOptions = ADVERTISE_WEEKS.map((weeks) => ({ label: t('manage.advertise.weeksOption', { count: weeks }), value: String(weeks) }))

  const handlePrice = async (weeks: number, format: AdvertiseFormat, regions: Region[]) => {
    const ret = await getPaymentAdvertisePrice({ weeks, format, regions })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    setEstimate(ret.value)
  }

  const handleBack = () => router.push('/manage/advertise')
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleEndsOn = (endsOn: string) => setValues({ ...values, endsOn: new Date(endsOn) })
  const handleImage = (file: File) => setValues({ ...values, image: file })

  const handleType = async (type: AdvertiseType) => {
    setValues({ ...values, type })
    if (type === AdvertiseType.All && !isAdvertiseVideoLong(duration)) await handlePrice(values.weeks, format, values.regions)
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

  const handleVideo = async (file: File) => {
    setValues((prev) => ({ ...prev, video: file }))
    const nextDuration = await videoDuration(file)
    const nextFormat = advertiseFormat(nextDuration)
    setDuration(nextDuration)
    setFormat(nextFormat)
    if (isAll && !isAdvertiseVideoLong(nextDuration)) await handlePrice(values.weeks, nextFormat, values.regions)
  }

  const handleForm = async () => {
    const { title, url, content, image, endsOn } = values
    if (!validate(isAll ? { title, url, content, image } : { title, url, content, image, endsOn })) return
    if (isVideoLong) {
      handleToast('error.advertiseVideoLength', true)
      return
    }
    handleLoading(true)
    const ret = await postAdvertiseCreate({ ...values, endsOn: isAll ? undefined : endsOn })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    if (!isAll) {
      handleLoading(false)
      router.push('/manage/advertise')
      return
    }
    const checkoutRet = await postPaymentAdvertiseCheckout({ advertiseUlid: ret.value.ulid, locale: toLocale(router.locale) })
    if (checkoutRet.isErr()) {
      handleLoading(false)
      router.push(`/manage/advertise/${ret.value.ulid}`)
      return
    }
    router.push(checkoutRet.value.url)
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={isAll ? t('manage.advertise.pay') : t('manage.button.create')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Advertise" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <TypeSelect type={values.type} weekly={price.weekly} isOneLimit={isOneLimit} onChange={handleType} />
          <ToggleCard label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <Input label={t('manage.form.title')} name="title" maxLength={100} required error={error} onChange={handleInput} />
          <Input label={t('manage.form.url')} name="url" type="url" maxLength={500} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.image')} accept="image/*" required error={error} onChange={handleImage} />
          <InputFile label={t('manage.advertise.video')} accept="video/*" error={isVideoLong ? t('error.advertiseVideoLength') : undefined} onChange={handleVideo} />
          {isAll ? (
            <>
              <RegionSelect regions={values.regions} onChange={handleRegions} />
              <SelectBox label={t('manage.advertise.weeks')} name="weeks" value={String(values.weeks)} options={weekOptions} onChange={handleWeeks} />
              <PriceSummary
                weeks={values.weeks}
                format={format}
                totalLabel={t('manage.advertise.total')}
                total={estimate.price}
                weekly={estimate.weekly}
                rate={estimate.rate}
                notes={[t('manage.advertise.videoHint'), t('manage.advertise.tierNote'), t('manage.advertise.payNote')]}
              />
            </>
          ) : (
            <DatePicker label={t('manage.form.period')} name="endsOn" value={values.endsOn ? datetimeLocal(values.endsOn).slice(0, 10) : ''} required error={error} onChange={handleEndsOn} />
          )}
        </VStack>
      </form>
    </Main>
  )
}
