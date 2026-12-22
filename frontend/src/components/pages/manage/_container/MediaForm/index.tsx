import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ChannelOut } from 'api/schema/channel'
import { VideoUpdateIn } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import Input from 'components/parts/Input'
import DateSelect from 'components/parts/Input/DateSelect'
import Select from 'components/parts/Input/Select'
import Textarea from 'components/parts/Input/Textarea'
import ToggleField from 'components/parts/Input/ToggleField'
import LimitedToggle from 'components/widgets/LimitedToggle'

export type MediaFormValues = Pick<VideoUpdateIn, 'categoryUlid' | 'title' | 'content' | 'isLimited' | 'isPublished' | 'publishedAt'>

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  channelUlid: string
  values: MediaFormValues
  error?: string
  isPublishedAtEdit?: boolean
  children?: React.ReactNode
  onChannel?: (channelUlid: string) => void
  onChange: (values: Partial<MediaFormValues>) => void
}

export default function ManageMediaForm(props: Props): React.JSX.Element {
  const { channels, categories, channelUlid, values, error, isPublishedAtEdit = true, children, onChannel, onChange } = props

  const { t } = useTranslation()

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]

  const handleLimited = () => onChange({ isLimited: !values.isLimited })
  const handlePublish = () => onChange({ isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => onChange({ publishedAt })
  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => onChannel?.(e.target.value)
  const handleCategory = (e: ChangeEvent<HTMLSelectElement>) => onChange({ categoryUlid: e.target.value })
  const handleTitle = (e: ChangeEvent<HTMLInputElement>) => onChange({ title: e.target.value })
  const handleContent = (e: ChangeEvent<HTMLTextAreaElement>) => onChange({ content: e.target.value })

  return (
    <>
      <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
      <LimitedToggle channelUlid={channelUlid} isActive={values.isLimited} onClick={handleLimited} />
      <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
      {children}
      <Select label={t('manage.form.channel')} value={channelUlid} name="channelUlid" options={channelOptions} full disabled={!onChannel} onChange={handleChannel} />
      <Select label={t('manage.form.category')} value={values.categoryUlid} name="categoryUlid" error={error} options={categoryOptions} full required onChange={handleCategory} />
      <Input label={t('manage.form.title')} value={values.title} name="title" error={error} maxLength={MEDIA_TITLE_MAX} required onChange={handleTitle} />
      <Textarea label={t('manage.form.content')} value={values.content} name="content" error={error} maxHeight="m" required onChange={handleContent} />
    </>
  )
}
