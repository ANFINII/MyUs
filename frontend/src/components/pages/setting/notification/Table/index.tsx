import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { UserNotificationIn } from 'api/schema/user/setting'
import { NotificationSound } from 'utils/constants/enum'
import Select from 'components/parts/Input/Select'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'

type NotificationKey = Exclude<keyof UserNotificationIn, 'sound'>

const notificationKeys: NotificationKey[] = ['isVideo', 'isAudio', 'isBlog', 'isComic', 'isPicture', 'isChat', 'isFollow', 'isReply', 'isMention', 'isLike', 'isViews', 'isRelation']

interface Props {
  values: UserNotificationIn
  onChange?: (values: Partial<UserNotificationIn>) => void
}

export default function SettingNotificationTable(props: Props): React.JSX.Element {
  const { values, onChange } = props

  const { t } = useTranslation()

  const isEdit = !!onChange
  const soundOptions = Object.values(NotificationSound).map((sound) => ({ label: t(`message.sound${sound}`), value: sound }))

  const handleSound = (e: ChangeEvent<HTMLSelectElement>) => onChange?.({ sound: e.target.value as NotificationSound })
  const handleToggle = (key: NotificationKey) => onChange?.({ [key]: !values[key] })

  return (
    <Table>
      <TableRow label={t('setting.notification.title')} isIndent>
        {t('setting.notification.description')}
      </TableRow>
      <TableRow label={t('message.sound')} isIndent={!isEdit}>
        {isEdit ? (
          <Select value={values.sound} name="sound" aria-label={t('message.sound')} options={soundOptions} full onChange={handleSound} />
        ) : (
          t(`message.sound${values.sound}`)
        )}
      </TableRow>
      {notificationKeys.map((key) => (
        <TableRow key={key} label={t('setting.notification.item', { name: key.slice(2) })} isIndent>
          <HStack gap="6">
            <Toggle isActive={values[key]} disable={!isEdit} onClick={() => handleToggle(key)} />
            <span>{t(`setting.notification.itemDescription.${key}`)}</span>
          </HStack>
        </TableRow>
      ))}
    </Table>
  )
}
