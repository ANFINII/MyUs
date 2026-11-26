import { useTranslation } from 'react-i18next'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import IconShare from 'components/parts/Icon/Share'

interface Props {
  path: string
}

export default function ShareButton(props: Props): React.JSX.Element {
  const { path } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(router.buildUrl(path))
      handleToast('share.copied', false)
    } catch {
      handleToast('share.failed', true)
    }
  }

  return <Button name={t('share.button')} size="s" icon={<IconShare size="1em" />} onClick={handleShare} />
}
