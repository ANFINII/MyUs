import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { Advertise, AdvertiseUpdateIn } from 'types/internal/advertise'
import { Category } from 'types/internal/category'
import { putManageAdvertise } from 'api/internal/manage/update'
import { postPaymentAdvertiseCheckout } from 'api/internal/payment'
import { AdvertiseStatus, AdvertiseType, Fetch, FetchError, Region } from 'utils/constants/enum'
import { isAdvertiseVideoLong } from 'utils/functions/advertise'
import { toLocale } from 'utils/functions/convert'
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
import Textarea from 'components/parts/Input/Textarea'
import ToggleCard from 'components/parts/Input/ToggleCard'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PriceSummary from '../PriceSummary'
import TargetSelect from '../TargetSelect'
import TypeSelect from '../TypeSelect'

interface Props {
  data: Advertise
  categories: Category[]
}

export default function ManageAdvertiseEdit(props: Props): React.JSX.Element {
  const { data, categories } = props
  const { title, url, content, publish, type, status, format, weeks, categoryUlids, regions, price, period } = data

  const router = useRouter()
  const { t } = useTranslation()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const { toast, handleToast } = useToast()
  const [values, setValues] = useState<AdvertiseUpdateIn>({ title, url, content, publish, categoryUlids, regions, period: period ?? '' })
  const [isVideoLong, setIsVideoLong] = useState<boolean>(false)

  const isAll = type === AdvertiseType.All
  const isPending = status === AdvertiseStatus.Pending

  const handleBack = () => router.push('/manage/advertise')
  const handlePublish = () => setValues({ ...values, publish: !values.publish })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handlePeriod = (period: string) => setValues({ ...values, period })
  const handleImage = (file: File) => setValues({ ...values, image: file })
  const handleCategories = (categoryUlids: string[]) => setValues({ ...values, categoryUlids })
  const handleRegions = (regions: Region[]) => setValues({ ...values, regions })

  const handleVideo = async (file: File) => {
    setValues((prev) => ({ ...prev, video: file }))
    const duration = await videoDuration(file)
    setIsVideoLong(isAdvertiseVideoLong(duration, type))
  }

  const handlePay = async () => {
    handleLoading(true)
    const ret = await postPaymentAdvertiseCheckout({ advertiseUlid: data.ulid, locale: toLocale(router.locale) })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const handleForm = async () => {
    const { title, url, content, period } = values
    if (!validate(isAll ? { title, url, content } : { title, url, content, period })) return
    if (isVideoLong) {
      handleToast('error.advertiseVideoLength', true)
      return
    }
    handleLoading(true)
    const ret = await putManageAdvertise(data.ulid, { ...values, period: isAll ? undefined : period })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      {isPending && <Button color="green" size="s" name={t('manage.advertise.payShort')} loading={loading} onClick={handlePay} />}
      <Button color="green" size="s" name={t('manage.button.save')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Advertise" type="table" size="l" toast={toast} isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <TypeSelect type={type} />
          <ToggleCard label={t('manage.form.publish')} isActive={values.publish} onClick={handlePublish} />
          <Input label={t('manage.form.title')} name="title" maxLength={100} value={values.title} required error={error} onChange={handleInput} />
          <Input label={t('manage.form.url')} name="url" type="url" maxLength={500} value={values.url} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" value={values.content} required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.image')} accept="image/*" required error={error} onChange={handleImage} />
          <InputFile label={t(isAll ? 'manage.advertise.videoAll' : 'manage.advertise.videoOne')} accept="video/*" error={isVideoLong ? t('error.advertiseVideoLength') : undefined} onChange={handleVideo} />
          {isAll ? (
            <>
              <TargetSelect categories={categories} categoryUlids={values.categoryUlids} regions={values.regions} onCategories={handleCategories} onRegions={handleRegions} />
              <PriceSummary
                weeks={weeks}
                format={format}
                totalLabel={isPending ? t('manage.advertise.total') : t('manage.advertise.paid')}
                total={price}
                notes={isPending ? [t('manage.advertise.pendingNote')] : [t('error.advertiseFormatExceeded')]}
              />
            </>
          ) : (
            <DatePicker label={t('manage.form.displayPeriod')} name="period" value={values.period ?? ''} required error={error} onChange={handlePeriod} />
          )}
        </VStack>
      </form>
    </Main>
  )
}
