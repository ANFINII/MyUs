import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { ImageItem } from 'types/internal/media/common'
import { postQuip } from 'api/internal/quip'
import { QuipCreateIn, QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { QUIP_IMAGE_MAX, QUIP_TEXT_MAX } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import AvatarLink from 'components/parts/Avatar/Link'
import Button from 'components/parts/Button'
import TextareaLine from 'components/parts/Input/Textarea/Line'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import ImageListEditor from 'components/widgets/ImageListEditor'
import style from './QuipForm.module.scss'

interface Props {
  onCreate: (quip: QuipOut) => void
}

export default function QuipForm(props: Props): React.JSX.Element {
  const { onCreate } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [text, setText] = useState<string>('')
  const [images, setImages] = useState<ImageItem[]>([])

  const isEmpty = !text.trim() && images.length === 0
  const isOver = text.length > QUIP_TEXT_MAX

  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)

  const handleSubmit = async () => {
    if (loading || isEmpty || isOver) return
    handleLoading(true)
    const request: QuipCreateIn = { channelUlid: '', parentUlid: '', text, images: images.flatMap((i) => (i.file ? [i.file] : [])) }
    const ret = await postQuip(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    onCreate(ret.value)
    setText('')
    setImages([])
  }

  return (
    <form method="POST" action="" className={style.form}>
      <HStack gap="4" align="start">
        <AvatarLink src={user.avatar} ulid={user.ulid} title={user.nickname} />
        <VStack gap="2" className="w_full">
          {user.isActive ? (
            <TextareaLine name="text" placeholder={t('quip.placeholder')} value={text} onChange={handleText} onSubmit={handleSubmit} />
          ) : (
            <TextareaLine name="text" placeholder={t('quip.loginRequired')} disabled />
          )}
          {user.isActive && <ImageListEditor label={t('quip.image.label')} addLabel={t('quip.image.add')} hint={t('quip.image.hint', { count: QUIP_IMAGE_MAX })} items={images} max={QUIP_IMAGE_MAX} onChange={setImages} />}
          <HStack justify="end" gap="4" align="center">
            <span className={cx(style.count, isOver && style.over)}>
              {text.length} / {QUIP_TEXT_MAX}
            </span>
            <Button color="blue" size="s" name={t('quip.submit')} disabled={!user.isActive || isEmpty || isOver} loading={loading} onClick={handleSubmit} />
          </HStack>
        </VStack>
      </HStack>
    </form>
  )
}
