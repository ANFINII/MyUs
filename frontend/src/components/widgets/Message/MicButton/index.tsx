import cx from 'utils/functions/cx'
import { useRecording } from 'components/hooks/useRecording'
import IconMic from 'components/parts/Icon/Mic'
import style from './MicButton.module.scss'

interface Props {
  disabled?: boolean
  onResult: (transcript: string) => void
}

export default function MicButton(props: Props): React.JSX.Element {
  const { disabled = false, onResult } = props

  const { isRecording, isSpeaking, isSupported, handleToggle } = useRecording({ onResult })

  if (!isSupported) return <></>

  return (
    <button type="button" className={cx(style.mic_button, isRecording && style.recording, isSpeaking && style.speaking)} disabled={disabled} onClick={handleToggle}>
      <IconMic size="16" />
    </button>
  )
}
