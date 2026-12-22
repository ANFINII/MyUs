import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { getSettingNotification, putSettingNotification } from 'api/internal/user/setting'
import { UserNotificationIn, UserNotificationOut } from 'api/schema/user/setting'
import { Fetch, FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'

interface Props {
  userNotification: UserNotificationOut
}

export default function SettingNotification(props: Props): React.JSX.Element {
  const { userNotification } = props

  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [values, setValues] = useState<UserNotificationIn>(userNotification)

  const handleToggle = (key: keyof UserNotificationIn) => setValues((prev) => ({ ...prev, [key]: !prev[key] }))

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await putSettingNotification(values)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Put, true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingNotification })
    handleLoading(false)
    handleToast(Fetch.Save, false)
  }

  const handleReset = async () => {
    const ret = await getSettingNotification()
    if (ret.isErr()) return handleToast(FetchError.Get, true)
    setValues(ret.value)
  }

  const notificationKeys: (keyof UserNotificationIn)[] = ['isVideo', 'isAudio', 'isBlog', 'isComic', 'isPicture', 'isChat', 'isFollow', 'isReply', 'isMention', 'isLike', 'isViews', 'isRelation']

  const button = (
    <HStack gap="4">
      <Button name={t('action.save')} color="green" size="s" loading={loading} onClick={handleSubmit} />
      <Button name={t('setting.button.reset')} color="blue" size="s" onClick={handleReset} />
    </HStack>
  )

  return (
    <Main title={t('setting.notification.title')} type="table" size="l" button={button}>
      <Table>
        <TableRow label={t('setting.notification.title')} isIndent>
          {t('setting.notification.description')}
        </TableRow>
        {notificationKeys.map((key) => (
          <TableRow key={key} label={t('setting.notification.item', { name: key.slice(2) })} isIndent>
            <HStack gap="6">
              <Toggle isActive={values[key]} onClick={() => handleToggle(key)} />
              <span>{t(`setting.notification.itemDescription.${key}`)}</span>
            </HStack>
          </TableRow>
        ))}
      </Table>
    </Main>
  )
}
