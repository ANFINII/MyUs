import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { putSettingMypage } from 'api/internal/user/setting'
import { UserMypageIn, UserMypageOut } from 'api/schema/user/setting'
import { FetchError } from 'utils/constants/enum'
import { previewUrl } from 'utils/functions/file'
import { useApiError } from 'components/hooks/useApiError'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconPicture from 'components/parts/Icon/Picture'
import Input from 'components/parts/Input'
import InputImage from 'components/parts/Input/Image'
import Textarea from 'components/parts/Input/Textarea'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import style from '../../Setting.module.scss'

interface Props {
  mypage: UserMypageOut
}

export default function SettingMypageEdit(props: Props): React.JSX.Element {
  const { mypage } = props

  const queryClient = useQueryClient()
  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { loading, handleLoading } = useLoading()
  const { message, handleError } = useApiError()
  const [bannerFile, setBannerFile] = useState<File>()
  const [bannerPreview, setBannerPreview] = useState<string>()
  const [mypageValues, setMypageValues] = useState<UserMypageOut>(mypage)

  const bannerUrl = bannerPreview ?? mypage.banner
  const handleBack = () => router.push('/setting/mypage')
  const handleMypageInput = (e: ChangeEvent<HTMLInputElement>) => setMypageValues({ ...mypageValues, [e.target.name]: e.target.value })
  const handleMypageText = (e: ChangeEvent<HTMLTextAreaElement>) => setMypageValues({ ...mypageValues, [e.target.name]: e.target.value })

  const handleBanner = (file: File) => {
    setBannerFile(file)
    setBannerPreview(previewUrl(file, bannerPreview))
  }

  const handleSubmit = async () => {
    handleLoading(true)
    const request: UserMypageIn = { ...mypageValues, bannerFile }
    const ret = await putSettingMypage(request)
    if (ret.isErr()) {
      const message = ret.error.message
      handleError(FetchError.Put, message)
      handleLoading(false)
      return
    }
    await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.settingMypage }), queryClient.invalidateQueries({ queryKey: queryKeys.userpage(user.ulid) }), queryClient.invalidateQueries({ queryKey: queryKeys.paymentMembershipAll })])
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button name={t('action.save')} color="green" size="s" loading={loading} onClick={handleSubmit} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title={t('setting.mypage.title')} type="table" size="l" button={button}>
      {message && (
        <Alert type="error" isPlain className="mb_8">
          {message}
        </Alert>
      )}

      <Table>
        <TableRow label={t('setting.mypage.banner')}>
          <InputImage
            id="banner"
            className={style.account_image_edit}
            icon={
              bannerUrl ? (
                <div className={style.mypage_image}>
                  <ExImage src={bannerUrl} width="270" height="56" />
                </div>
              ) : (
                <div className={style.account_image_edit}>
                  <IconPicture size="56" />
                </div>
              )
            }
            onChange={handleBanner}
          />
        </TableRow>
        <TableRow label={t('setting.mypage.email')}>
          <Input value={mypageValues.email} name="email" maxLength={120} onChange={handleMypageInput} />
        </TableRow>
        <TableRow label={t('setting.mypage.followees')} isIndent>
          {mypageValues.followeeCount}
        </TableRow>
        <TableRow label={t('setting.mypage.followers')} isIndent>
          {mypageValues.followerCount}
        </TableRow>
        <TableRow label={t('setting.mypage.plan')} isIndent>
          {mypageValues.plan}
        </TableRow>
        <TableRow label={t('setting.mypage.bio')}>
          <Textarea name="bio" defaultValue={mypageValues.bio} onChange={handleMypageText} />
        </TableRow>
      </Table>
    </Main>
  )
}
