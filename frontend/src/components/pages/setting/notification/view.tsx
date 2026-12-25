import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getSettingNotification, putSettingNotification } from 'api/internal/user/setting'
import { UserNotificationIn, UserNotificationOut } from 'api/schema/user/setting'
import { ChatSound, Fetch, FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Select from 'components/parts/Input/Select'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import style from '../Setting.module.scss'

type NotificationKey = Exclude<keyof UserNotificationIn, 'chatSound'>

interface Props {
  userNotification: UserNotificationOut
}

export default function SettingNotification(props: Props): React.JSX.Element {
  const { userNotification } = props

  const { t } = useTranslation()
  const { updateUser } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [values, setValues] = useState<UserNotificationIn>(userNotification)

  const handleSound = (e: ChangeEvent<HTMLSelectElement>) => setValues((prev) => ({ ...prev, chatSound: e.target.value as ChatSound }))
  const handleToggle = (key: NotificationKey) => setValues((prev) => ({ ...prev, [key]: !prev[key] }))

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await putSettingNotification(values)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Put, true)
      return
    }
    await updateUser()
    handleLoading(false)
    handleToast(Fetch.Save, false)
  }

  const handleReset = async () => {
    const ret = await getSettingNotification()
    if (ret.isErr()) return handleToast(FetchError.Get, true)
    setValues(ret.value)
  }

  const soundOptions = [
    { label: t('message.soundOff'), value: ChatSound.Off },
    { label: t('message.soundAll'), value: ChatSound.All },
    { label: t('message.soundMention'), value: ChatSound.Mention },
  ]

  const notificationKeys: NotificationKey[] = ['isVideo', 'isAudio', 'isBlog', 'isComic', 'isPicture', 'isChat', 'isFollow', 'isReply', 'isMention', 'isLike', 'isViews', 'isRelation']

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
        <TableRow label={t('message.sound')} isIndent>
          <Select value={values.chatSound} name="chatSound" aria-label={t('message.sound')} className={style.sound_select} size="s" options={soundOptions} onChange={handleSound} />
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
