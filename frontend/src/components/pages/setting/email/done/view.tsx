import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import VStack from 'components/parts/Stack/Vertical'
import style from '../../Setting.module.scss'

export default function EmailDone(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()

  const handleBack = () => router.push('/setting/profile')

  return (
    <Main title={t('setting.email.title')} size="s" isFooter>
      <article className={style.article_pass}>
        <div className={cx(style.form_account, style.password_done)}>
          <p className="fs_14">{t('setting.email.done')}</p>
          <VStack className="mv_24">
            <Button name={t('status.back')} color="blue" size="l" onClick={handleBack} />
          </VStack>
        </div>
      </article>
    </Main>
  )
}
