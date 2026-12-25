import { useEffect, useEffectEvent } from 'react'
import { API_URL } from 'lib/config'
import { snakeCamel } from 'utils/functions/convert'

const RECONNECT_BASE_MS = 1000
const RECONNECT_MAX_MS = 30000

interface Props<T> {
  path?: string
  onMessage: (data: T) => void
  onReconnect?: () => void
}

export function useWebSocket<T>(props: Props<T>): void {
  const { path, onMessage, onReconnect } = props

  const handleMessage = useEffectEvent((data: T) => onMessage(data))
  const handleReconnect = useEffectEvent(() => onReconnect?.())

  useEffect(() => {
    if (!path) return

    const apiUrl = new URL(API_URL)
    const wsScheme = apiUrl.protocol === 'https:' ? 'wss' : 'ws'
    const url = `${wsScheme}://${apiUrl.host}${path}`
    let ws: WebSocket | null = null
    let timer: ReturnType<typeof setTimeout> | null = null
    let retry = 0
    let isClosed = false

    const connect = () => {
      ws = new WebSocket(url)
      ws.onopen = () => {
        if (retry > 0) handleReconnect()
        retry = 0
      }
      ws.onmessage = (event: MessageEvent<string>) => {
        handleMessage(snakeCamel(JSON.parse(event.data)) as T)
      }
      ws.onclose = () => {
        if (isClosed) return
        timer = setTimeout(connect, Math.min(RECONNECT_BASE_MS * 2 ** retry, RECONNECT_MAX_MS))
        retry += 1
      }
    }

    connect()

    return () => {
      isClosed = true
      if (timer) clearTimeout(timer)
      ws?.close()
    }
  }, [path])
}
