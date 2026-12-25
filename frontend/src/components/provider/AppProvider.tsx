import { AudioPlayerProvider } from 'components/provider/AudioPlayerProvider'
import { I18nProvider } from 'components/provider/I18nProvider'
import { MediaAsideProvider } from 'components/provider/MediaAsideProvider'
import { QueryProvider } from 'components/provider/QueryProvider'
import { ToastProvider } from 'components/provider/ToastProvider'
import { UserProvider } from 'components/provider/UserProvider'
import { VideoPipProvider } from 'components/provider/VideoPipProvider'

interface Props {
  children: React.ReactNode
}

export function AppProvider(props: Props): React.JSX.Element {
  const { children } = props

  return (
    <I18nProvider>
      <QueryProvider>
        <UserProvider>
          <ToastProvider>
            <AudioPlayerProvider>
              <VideoPipProvider>
                <MediaAsideProvider>{children}</MediaAsideProvider>
              </VideoPipProvider>
            </AudioPlayerProvider>
          </ToastProvider>
        </UserProvider>
      </QueryProvider>
    </I18nProvider>
  )
}
