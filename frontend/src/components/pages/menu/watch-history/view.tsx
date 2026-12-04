import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { deleteWatchHistory } from 'api/internal/media/common'
import { HomeOut } from 'api/schema/media'
import { Fetch, FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Modal from 'components/parts/Modal'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import Empty from 'components/widgets/Status/Empty'

interface Props {
  data: HomeOut
}

export default function WatchHistory(props: Props): React.JSX.Element {
  const { data } = props
  const { videos, audios, blogs, comics, pictures, chats } = data

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)

  const isEmpty = [videos, audios, blogs, comics, pictures, chats].every((items) => items.length === 0)

  const handleModal = () => setIsModal(!isModal)

  const handleDelete = async () => {
    handleLoading(true)
    const ret = await deleteWatchHistory()
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    queryClient.setQueryData<HomeOut>(queryKeys.watchHistory, { videos: [], audios: [], blogs: [], comics: [], pictures: [], chats: [] })
    setIsModal(false)
    handleToast(Fetch.Delete, false)
  }

  const button = isEmpty ? undefined : <Button color="red" size="s" name={t('watchHistory.delete')} onClick={handleModal} />

  return (
    <Main title="Watch History" button={button}>
      {isEmpty ? <Empty content={t('watchHistory.none')} /> : <MediaIndexList media={data} />}
      <Modal
        open={isModal}
        onClose={handleModal}
        title={t('watchHistory.delete')}
        size="s"
        actions={[
          { name: t('watchHistory.delete'), color: 'red', loading, onClick: handleDelete },
          { name: t('action.cancel'), color: 'white', disabled: loading, onClick: handleModal },
        ]}
      >
        <div>{t('watchHistory.deleteConfirm')}</div>
      </Modal>
    </Main>
  )
}
