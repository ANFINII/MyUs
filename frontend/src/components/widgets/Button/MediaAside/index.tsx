import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useMediaAside } from 'components/hooks/useMediaAside'
import IconSideBarReverse from 'components/parts/Icon/SideBarReverse'
import style from './MediaAside.module.scss'

export default function MediaAsideButton(): React.JSX.Element {
  const { t } = useTranslation()
  const { isWide, isAside, handleAside } = useMediaAside()

  const label = isAside ? t('mediaDetail.asideDown') : t('mediaDetail.asideUp')

  if (!isWide) return <></>

  return (
    <button type="button" title={label} aria-label={label} className={cx(style.media_aside, isAside && style.active)} onClick={handleAside}>
      <IconSideBarReverse size="16" />
    </button>
  )
}
