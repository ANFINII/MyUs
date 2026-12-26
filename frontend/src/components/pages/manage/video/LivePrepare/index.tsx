import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { liveMeQuery } from 'lib/query/options'
import { postLiveKey } from 'api/internal/live'
import { FetchError, LiveStatus, LiveStopReason } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import style from './LivePrepare.module.scss'

interface Props {
  ulid: string
}

export default function LivePrepare(props: Props): React.JSX.Element {
  const { ulid } = props

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { data } = useQuery(liveMeQuery(ulid))
  const [isKeyView, setIsKeyView] = useState<boolean>(false)

  if (!data) return <></>

  const handleKeyView = () => setIsKeyView(!isKeyView)

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text)
    handleToast(t('live.copied'), false)
  }

  const handleKeyCreate = async () => {
    handleLoading(true)
    const ret = await postLiveKey(ulid)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    await queryClient.invalidateQueries(liveMeQuery(ulid))
    handleLoading(false)
  }

  const renderUsage = (label: string, seconds: number, max: number) => {
    const params = { hours: Math.floor(seconds / 3600), minutes: Math.floor((seconds % 3600) / 60), max: max / 3600 }
    return (
      <div>
        <div className={style.usage}>
          <span>{label}</span>
          <span>{t('live.usage', params)}</span>
        </div>
        <progress className={style.bar} value={Math.min(seconds, max)} max={max} />
      </div>
    )
  }

  return (
    <section className={style.prepare}>
      <span className={style.state}>{t(`live.status.${data.status}`)}</span>
      {data.stopReason !== LiveStopReason.None && <Alert type="error">{t(`live.stopReason.${data.stopReason}`)}</Alert>}
      {data.status !== LiveStatus.Ended && (
        <>
          <div>
            <div className={style.label}>{t('live.ingestUrl')}</div>
            <div className={style.row}>
              <code className={style.value}>{data.ingestUrl}</code>
              <Button name={t('live.copy')} color="blue" size="s" onClick={() => handleCopy(data.ingestUrl)} />
            </div>
          </div>
          <div>
            <div className={style.label}>{t('live.streamKey')}</div>
            <div className={style.row}>
              <code className={style.value}>{isKeyView ? data.streamKey : '••••••••••••••••'}</code>
              <Button name={isKeyView ? t('live.hide') : t('live.show')} color="white" size="s" onClick={handleKeyView} />
              <Button name={t('live.recreate')} color="white" size="s" loading={loading} onClick={handleKeyCreate} />
              <Button name={t('live.copy')} color="blue" size="s" onClick={() => handleCopy(data.streamKey)} />
            </div>
            <p className={style.hint}>{t('live.keyHint')}</p>
          </div>
        </>
      )}
      {renderUsage(t('live.broadcastUsage'), data.broadcastSeconds, data.broadcastSecondsMax)}
      {renderUsage(t('live.viewerUsage'), data.viewerSeconds, data.viewerSecondsMax)}
    </section>
  )
}
