import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { getAddress } from 'api/external/address'
import { putSettingProfile } from 'api/internal/user/setting'
import { UserProfileOut, UserProfileIn } from 'api/schema/user/setting'
import { prefectures } from 'utils/constants/address'
import { FetchError, GenderType } from 'utils/constants/enum'
import { birthdayDate, birthdayParts } from 'utils/functions/datetime'
import { previewUrl } from 'utils/functions/file'
import { getAge } from 'utils/functions/user'
import { useApiError } from 'components/hooks/useApiError'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import DateSelect from 'components/parts/Input/DateSelect'
import Radio from 'components/parts/Input/Radio'
import Select from 'components/parts/Input/Select'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import AvatarInput from 'components/widgets/AvatarInput'

interface Props {
  profile: UserProfileOut
}

export default function SettingProfileEdit(props: Props): React.JSX.Element {
  const { profile } = props

  const router = useRouter()
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { user, updateUser } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const { message, setMessage, handleError } = useApiError()
  const [avatarFile, setAvatarFile] = useState<File>()
  const [avatarPreview, setAvatarPreview] = useState<string>()
  const [values, setValues] = useState<UserProfileOut>(profile)

  const countryOptions = Object.entries(t('country', { returnObjects: true })).map(([value, label]) => ({ label, value }))
  const prefectureOptions = prefectures.map((p) => ({ label: t(`prefecture.${p.key}`), value: p.value }))
  const avatarUrl = avatarPreview ?? profile.avatar

  const handleBack = () => router.push('/setting/profile')
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleBirthday = (date: Date) => setValues({ ...values, ...birthdayParts(date) })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleAvatar = (file: File) => {
    setAvatarFile(file)
    setAvatarPreview(previewUrl(file, avatarPreview))
  }

  const handleAutoAddress = async () => {
    const ret = await getAddress(values.postalCode)
    if (ret.isErr()) return handleToast(FetchError.Get, true)
    const results = ret.value.results
    if (results && results[0]) {
      const result = results[0]
      setValues({ ...values, prefecture: result.address1, city: result.address2, street: result.address3 })
      setMessage('')
    } else {
      setMessage(t('setting.profile.addressNotFound'))
    }
  }

  const handlSubmit = async () => {
    const { email, username, nickname, lastName, firstName } = values
    if (!validate({ email, username, nickname, lastName, firstName })) return
    handleLoading(true)
    const request: UserProfileIn = { ...values, avatarFile }
    const ret = await putSettingProfile(request)
    handleLoading(false)
    if (ret.isErr()) {
      const message = ret.error.message
      handleError(FetchError.Put, message)
      return
    }
    await Promise.all([updateUser(), queryClient.invalidateQueries({ queryKey: queryKeys.settingProfile }), queryClient.invalidateQueries({ queryKey: queryKeys.userpage(user.ulid) })])
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button name={t('action.save')} color="green" size="s" loading={loading} onClick={handlSubmit} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title={t('setting.profile.title')} type="table" size="l" button={button}>
      {message && (
        <Alert type="error" isPlain className="mb_8">{message}</Alert>
      )}

      <Table>
        <TableRow label={t('setting.profile.avatar')}>
          <AvatarInput src={avatarUrl} onChange={handleAvatar} />
        </TableRow>
        <TableRow label={t('setting.profile.email')}>
          <Input value={values.email} name="email" error={error} maxLength={120} required onChange={handleInput} />
        </TableRow>
        <TableRow label={t('setting.profile.username')}>
          <Input value={values.username} name="username" placeholder={t('setting.profile.usernamePlaceholder')} error={error} maxLength={20} required onChange={handleInput} />
        </TableRow>
        <TableRow label={t('setting.profile.nickname')}>
          <Input value={values.nickname} name="nickname" error={error} maxLength={60} required onChange={handleInput} />
        </TableRow>
        <TableRow label={t('setting.profile.name')}>
          <HStack gap="1" full>
            <Input value={values.lastName} name="lastName" placeholder={t('setting.profile.lastName')} error={error} maxLength={30} required onChange={handleInput} />
            <Input value={values.firstName} name="firstName" placeholder={t('setting.profile.firstName')} error={error} maxLength={30} required onChange={handleInput} />
          </HStack>
        </TableRow>
        <TableRow label={t('setting.profile.birthday')}>
          <DateSelect value={birthdayDate(values.year, values.month, values.day)} mode="past" onChange={handleBirthday} />
        </TableRow>
        <TableRow label={t('setting.profile.age')} isIndent>
          {t('setting.profile.ageValue', { count: getAge(values.year, values.month, values.day) })}
        </TableRow>
        <TableRow label={t('setting.profile.gender')}>
          <HStack gap="6" className="pl_4">
            {Object.entries(GenderType).map(([key, value]) => (
              <Radio key={key} label={t(`gender.${value}`)} name="gender" value={value} checked={value === values.gender} onChange={handleInput} />
            ))}
          </HStack>
        </TableRow>
        <TableRow label={t('setting.profile.phone')}>
          <Input value={values.phone} type="tel" name="phone" maxLength={15} onChange={handleInput} />
        </TableRow>
        <TableRow label={t('setting.profile.country')}>
          <Select value={values.country} name="country" options={countryOptions} full onChange={handleSelect} />
        </TableRow>
        <TableRow label={t('setting.profile.postalCode')}>
          <div className="d_flex">
            <Input value={values.postalCode} type="tel" name="postalCode" className="mr_2" maxLength={8} onChange={handleInput} />
            <Button name={t('setting.profile.autoAddress')} onClick={handleAutoAddress} />
          </div>
        </TableRow>
        <TableRow label={t('setting.profile.address')}>
          <HStack gap="1" full>
            <Select value={values.prefecture} name="prefecture" placeholder={t('input.prefecture')} options={prefectureOptions} full onChange={handleSelect} />
            <Input value={values.city} name="city" placeholder={t('setting.profile.city')} maxLength={255} onChange={handleInput} />
            <Input value={values.street} name="street" placeholder={t('setting.profile.street')} maxLength={255} onChange={handleInput} />
          </HStack>
        </TableRow>
      </Table>
    </Main>
  )
}
