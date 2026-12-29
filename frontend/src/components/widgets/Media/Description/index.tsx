import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { Option } from 'types/internal/common'
import cx from 'utils/functions/cx'
import ButtonExpand from 'components/parts/Button/Expand'
import Divide from 'components/parts/Divide'
import VStack from 'components/parts/Stack/Vertical'
import style from './Description.module.scss'

interface Props {
  content: string
  metas?: Option[]
  isExpand: boolean
  isFill?: boolean
  title?: string
  className?: string
  onExpand: () => void
}

export default function MediaDescription(props: Props): React.JSX.Element {
  const { content, metas, isExpand, isFill = false, title, className, onExpand } = props

  const { t } = useTranslation()

  const footer = metas && (
    <>
      <Divide height="thin" marginV="mv_0" />
      <dl className={style.metas}>
        {metas.map(({ label, value }) => (
          <Fragment key={label}>
            <dt className={style.title}>{label}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
    </>
  )

  return (
    <div className={cx(style.description, isExpand && style.expand, isFill && style.fill, className)}>
      <div className={style.header}>
        <span className={style.title}>{title ?? t('manage.form.content')}</span>
        <ButtonExpand title={isExpand ? t('action.collapse') : t('action.expand')} size={isFill ? 's' : 'm'} isExpand={isExpand} background="gray" onClick={onExpand} />
      </div>
      <VStack gap="10" className={style.body}>
        <p className={style.content}>{content}</p>
        {isFill ? (
          <div className={style.foot}>
            <VStack gap="10" className={style.clip}>
              {footer}
            </VStack>
          </div>
        ) : (
          footer
        )}
      </VStack>
    </div>
  )
}
