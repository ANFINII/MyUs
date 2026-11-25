import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import style from './ColorMenu.module.scss'

export const COLORS = [
  { name: 'colorBlack', value: 'rgb(35, 40, 60)' },
  { name: 'colorGray', value: 'rgb(150, 155, 175)' },
  { name: 'colorRed', value: 'rgb(220, 50, 50)' },
  { name: 'colorOrange', value: 'rgb(230, 120, 0)' },
  { name: 'colorYellow', value: 'rgb(240, 190, 0)' },
  { name: 'colorGreen', value: 'rgb(40, 160, 80)' },
  { name: 'colorTeal', value: 'rgb(10, 115, 120)' },
  { name: 'colorBlue', value: 'rgb(35, 100, 200)' },
  { name: 'colorPurple', value: 'rgb(120, 80, 200)' },
  { name: 'colorPink', value: 'rgb(255, 0, 130)' },
] as const

interface Props {
  value: string
  title: string
  onChange: (color: string) => void
}

export default function ColorMenu(props: Props): React.JSX.Element {
  const { value, title, onChange } = props

  const { t } = useTranslation()

  const [isMenu, setIsMenu] = useState<boolean>(false)

  const isCustom = !COLORS.some((color) => color.value === value)

  const handleMenu = () => setIsMenu((prev) => !prev)

  const handleColor = (color: string) => {
    onChange(color)
    setIsMenu(false)
  }

  const handleCustomColor = (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)

  return (
    <div className={style.color_menu}>
      <button type="button" className={style.button} title={title} onClick={handleMenu}>
        <span className={style.swatch} style={{ background: value }} />
        <span className={style.arrow}>▾</span>
      </button>
      {isMenu && (
        <div className={style.menu}>
          <div className={style.colors}>
            {COLORS.map((color) => (
              <button
                key={color.name}
                type="button"
                title={t(`textEditor.${color.name}`)}
                aria-label={t(`textEditor.${color.name}`)}
                className={cx(style.swatch, value === color.value && style.selected)}
                style={{ background: color.value }}
                onClick={() => handleColor(color.value)}
              />
            ))}
          </div>
          <label className={style.custom}>
            <span className={cx(style.swatch, style.rainbow, isCustom && style.selected)} style={isCustom ? { background: value } : undefined} />
            {t('textEditor.colorCustom')}
            <input type="color" className={style.color_input} onChange={handleCustomColor} />
          </label>
        </div>
      )}
    </div>
  )
}
