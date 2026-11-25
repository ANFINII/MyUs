import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import style from './Guide.module.scss'

interface Props {
  id: string
  eyebrow: string
  title: string
  lead?: string
  isExpand?: boolean
  action?: React.ReactNode
  children: React.ReactNode
}

export default function GuideSection(props: Props): React.JSX.Element {
  const { id, eyebrow, title, lead, isExpand = false, action, children } = props

  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const sectionRef = useRef<HTMLElement>(null)

  const handleExpand = () => {
    sectionRef.current?.querySelectorAll('details').forEach((details) => {
      details.open = !isOpen
    })
    setIsOpen(!isOpen)
  }

  return (
    <section ref={sectionRef} id={id} className={style.section}>
      <div className={style.section_head}>
        <div>
          <h2 className={style.section_title}>
            <small>{eyebrow}</small>
            {title}
          </h2>
          {lead && <p className={style.section_lead}>{lead}</p>}
        </div>
        {action}
        {isExpand && (
          <button type="button" className={style.expand} onClick={handleExpand}>
            {isOpen ? t('menu.guide.collapse') : t('menu.guide.expand')}
          </button>
        )}
      </div>
      {children}
    </section>
  )
}
