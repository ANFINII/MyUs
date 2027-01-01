import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import IconEye from 'components/parts/Icon/Eye'
import style from './Password.module.scss'
import Input from '..'

interface Props {
  value?: string
  name: string
  placeholder: string
  error?: string
  autoComplete?: string
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void
}

export default function Password(props: Props): React.JSX.Element {
  const { t } = useTranslation()
  const [isVisible, setIsVisible] = useState<boolean>(false)

  const label = t(isVisible ? 'input.passwordHide' : 'input.passwordShow')

  const handleVisible = () => setIsVisible(!isVisible)

  return (
    <Input
      type={isVisible ? 'text' : 'password'}
      autoCapitalize="none"
      minLength={8}
      maxLength={64}
      required
      spellCheck={false}
      action={
        <button type="button" aria-label={label} title={label} className={style.visible} onClick={handleVisible}>
          <IconEye size="18" type={isVisible ? 'off' : 'on'} />
        </button>
      }
      {...props}
    />
  )
}
