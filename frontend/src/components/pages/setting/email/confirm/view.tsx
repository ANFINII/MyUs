import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postEmailChange } from 'api/internal/auth'
import { FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import VStack from 'components/parts/Stack/Vertical'
import style from '../../Setting.module.scss'

interface Props {
  token: string
  email: string
}

export default function EmailConfirm(props: Props): React.JSX.Element {
  const { token, email } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()

  const handleBack = () => router.push('/setting/profile')

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await postEmailChange({ token })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push('/setting/email/done')
  }

  return (
    <Main title={t('setting.email.title')} size="s" isFooter>
      <article className={style.article_pass}>
        <div className={style.form_account}>
          <Input value={email} type="email" name="email" disabled />

          <VStack gap="12" className="mv_40">
            <Button name={t('action.change')} color="green" size="l" loading={loading} onClick={handleSubmit} />
            <Button name={t('status.back')} color="blue" size="l" onClick={handleBack} />
          </VStack>
        </div>
      </article>
    </Main>
  )
}
