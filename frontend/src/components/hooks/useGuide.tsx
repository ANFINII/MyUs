import { useTranslation } from 'react-i18next'
import { GuideText } from 'types/internal/guide'
import { GuideKey } from 'utils/constants/guide'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'

export function useGuide(): Record<GuideKey, GuideText> {
  const { t } = useTranslation()
  const isLiveEnabled = useLiveEnabled()

  const pages: Record<GuideKey, GuideText> = t('menu.guide.pages', { returnObjects: true })
  if (isLiveEnabled) return pages

  return { ...pages, video: { ...pages.video, liveSteps: undefined, liveTips: undefined } }
}
