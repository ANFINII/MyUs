import { useEffect, useRef, useState } from 'react'
import style from './ScrollDebug.module.scss'

const INTERVAL_MS = 200

const box = (element: Element | null): string => (element ? `${Math.round(element.scrollTop)} / ${element.scrollHeight - element.clientHeight} (client ${element.clientHeight})` : '-')

export default function ScrollDebug(): React.JSX.Element {
  const [lines, setLines] = useState<string[]>([])
  const dvhRef = useRef<HTMLDivElement>(null)
  const svhRef = useRef<HTMLDivElement>(null)
  const lvhRef = useRef<HTMLDivElement>(null)
  const safeRef = useRef<HTMLDivElement>(null)

  const isDebug = new URLSearchParams(window.location.search).get('debug') === 'scroll'

  useEffect(() => {
    if (!isDebug) return
    const update = () => {
      const main = document.querySelector('main')
      const viewport = window.visualViewport
      setLines([
        `inner ${window.innerWidth} x ${window.innerHeight} / screen ${window.screen.height} / dpr ${window.devicePixelRatio}`,
        `visual h ${Math.round(viewport?.height ?? 0)} scale ${viewport?.scale.toFixed(3)} offsetTop ${Math.round(viewport?.offsetTop ?? 0)} pageTop ${Math.round(viewport?.pageTop ?? 0)}`,
        `dvh ${dvhRef.current?.offsetHeight} / svh ${svhRef.current?.offsetHeight} / lvh ${lvhRef.current?.offsetHeight} / safe-bottom ${safeRef.current?.offsetHeight}`,
        `doc ${box(document.scrollingElement)}`,
        `layout ${box(main?.parentElement ?? null)}`,
        `main ${box(main)}`,
      ])
    }
    update()
    const timer = setInterval(update, INTERVAL_MS)
    document.addEventListener('scroll', update, true)
    return () => {
      clearInterval(timer)
      document.removeEventListener('scroll', update, true)
    }
  }, [isDebug])

  if (!isDebug) return <></>

  return (
    <>
      <div ref={dvhRef} className={`${style.probe} ${style.dvh}`} />
      <div ref={svhRef} className={`${style.probe} ${style.svh}`} />
      <div ref={lvhRef} className={`${style.probe} ${style.lvh}`} />
      <div ref={safeRef} className={`${style.probe} ${style.safe}`} />
      <pre className={style.panel}>{lines.join('\n')}</pre>
    </>
  )
}
