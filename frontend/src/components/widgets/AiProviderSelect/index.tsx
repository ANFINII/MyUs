import { ChangeEvent } from 'react'
import { AiProvider } from 'utils/constants/enum'
import Select from 'components/parts/Input/Select'

interface Props {
  value?: AiProvider
  providers: AiProvider[]
  color?: 'blue' | 'purple'
  className?: string
  onChange: (provider: AiProvider) => void
}

export default function AiProviderSelect(props: Props): React.JSX.Element {
  const { value, providers, color, className, onChange } = props

  const options = providers.map((provider) => ({ label: provider, value: provider }))

  const handleChange = (e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value as AiProvider)

  if (providers.length === 0) return <></>

  return <Select value={value ?? ''} options={options} size="s" color={color} className={className} onChange={handleChange} />
}
