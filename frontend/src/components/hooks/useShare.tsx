import { getPlayerTime } from 'utils/functions/media/common'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'

interface OutProps {
  handleCopyLink: (path: string) => Promise<void>
  handleCopyTitleLink: (path: string, title: string) => Promise<void>
  handleCopyTimeLink: (path: string) => Promise<void>
}

export function useShare(): OutProps {
  const router = useRouter()
  const { handleToast } = useToast()

  const handleCopy = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text)
      handleToast(message, false)
    } catch {
      handleToast('share.failed', true)
    }
  }

  const handleCopyLink = async (path: string) => handleCopy(router.buildUrl(path), 'share.copied')
  const handleCopyTitleLink = async (path: string, title: string) => handleCopy(`${title} | MyUs\n${router.buildUrl(path)}`, 'share.titleLinkCopied')
  const handleCopyTimeLink = async (path: string) => handleCopy(router.buildUrl(`${path}?t=${getPlayerTime()}`), 'share.timeLinkCopied')

  return { handleCopyLink, handleCopyTitleLink, handleCopyTimeLink }
}
