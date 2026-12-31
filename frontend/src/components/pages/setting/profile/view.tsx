import { useTranslation } from 'react-i18next'
import { UserProfileOut } from 'api/schema/user/setting'
import { getAge, getFullName } from 'utils/functions/user'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import IconPerson from 'components/parts/Icon/Person'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import LightBox from 'components/widgets/LightBox'
import style from '../Setting.module.scss'

interface Props {
  profile: UserProfileOut
}

export default function SettingProfile(props: Props): React.JSX.Element {
  const { profile } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleEdit = () => router.push('/setting/profile/edit')
  const handleEmail = () => router.push('/setting/email/change')
  const handlePassword = () => router.push('/setting/password/change')

  const button = (
    <HStack justify="end" gap="4" wrap>
      <Button name={t('action.edit')} color="blue" size="s" onClick={handleEdit} />
      <Button name={t('setting.email.title')} color="blue" size="s" onClick={handleEmail} />
      <Button name={t('setting.password.title')} color="blue" size="s" onClick={handlePassword} />
    </HStack>
  )

  return (
    <Main title={t('setting.profile.title')} type="table" size="l" button={button}>
      <Table>
        <TableRow label={t('setting.profile.avatar')}>
          {profile.avatar !== '' ? (
            <label className={style.account_image}>
              <LightBox size="56" src={profile.avatar} title={profile.nickname} />
            </label>
          ) : (
            <label className={style.account_image_edit}>
              <IconPerson size="56" type="square" />
            </label>
          )}
        </TableRow>
        <TableRow label={t('setting.profile.email')} isIndent>
          {profile.email}
        </TableRow>
        <TableRow label={t('setting.profile.username')} isIndent>
          {profile.username}
        </TableRow>
        <TableRow label={t('setting.profile.nickname')} isIndent>
          {profile.nickname}
        </TableRow>
        <TableRow label={t('setting.profile.name')} isIndent>
          {getFullName(profile.lastName, profile.firstName)}
        </TableRow>
        <TableRow label={t('setting.profile.birthday')} isIndent>
          {t('setting.profile.birthdayValue', { year: profile.year, month: profile.month, day: profile.day })}
        </TableRow>
        <TableRow label={t('setting.profile.age')} isIndent>
          {t('setting.profile.ageValue', { count: getAge(profile.year, profile.month, profile.day) })}
        </TableRow>
        <TableRow label={t('setting.profile.gender')} isIndent>
          {t(`gender.${profile.gender}`)}
        </TableRow>
        <TableRow label={t('setting.profile.phone')} isIndent>
          {profile.phone}
        </TableRow>
        <TableRow label={t('setting.profile.country')} isIndent>
          {t(`country.${profile.country}`)}
        </TableRow>
        <TableRow label={t('setting.profile.postalCode')} isIndent>
          {profile.postalCode}
        </TableRow>
        <TableRow label={t('setting.profile.address')} isIndent>
          {profile.prefecture}
          {profile.city}
          {profile.street}
        </TableRow>
      </Table>
    </Main>
  )
}
