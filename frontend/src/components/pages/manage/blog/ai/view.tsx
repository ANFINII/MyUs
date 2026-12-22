import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putBlog } from 'api/internal/media/update'
import { BlogOut } from 'api/schema/media'
import { Fetch, FetchError } from 'utils/constants/enum'
import { blogUpdateIn, normalizeRichtext } from 'utils/functions/media/blog'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import HStack from 'components/parts/Stack/Horizontal'
import TextEditor from 'components/widgets/TextEditor'

interface Props {
  data: BlogOut
  field: 'richtext' | 'paidText'
}

export default function ManageBlogAi(props: Props): React.JSX.Element {
  const { data, field } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [html, setHtml] = useState<string>(data[field])

  const handleChange = (html: string) => setHtml(normalizeRichtext(html))
  const handleBack = () => router.push(`/manage/blog/${data.ulid}`)

  const handleSave = async () => {
    handleLoading(true)
    const ret = await putBlog(data.ulid, { ...blogUpdateIn(data), [field]: html })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageBlog(data.ulid) })
    handleToast(Fetch.Save, false)
    await handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('manage.button.saveBack')} loading={loading} onClick={handleSave} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Blog AI" type="table" size="l" isFooter={false} button={button}>
      <TextEditor label={t(`manage.form.${field}`)} value={html} isAi isAiPage onChange={handleChange} />
    </Main>
  )
}
