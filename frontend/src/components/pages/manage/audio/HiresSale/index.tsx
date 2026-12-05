import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { deleteHires } from 'api/internal/media/delete'
import { putHires } from 'api/internal/media/update'
import { HiresIn } from 'api/schema/media/media'
import { HiresOut } from 'api/schema/media/media'
import { PaymentSellerOut, ProductOut } from 'api/schema/payment'
import { Fetch, FetchError, ProductStatus, SaleStatus } from 'utils/constants/enum'
import { flacHires, hiresError, hiresLabel } from 'utils/functions/media/audio'
import { priceAmount, priceText } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import InputFile from 'components/parts/Input/File'
import ToggleCard from 'components/parts/Input/ToggleCard'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PlanHint from 'components/widgets/PlanHint'
import style from './HiresSale.module.scss'

interface Props {
  ulid: string
  seller: PaymentSellerOut
  hires?: HiresOut
  product?: ProductOut
}

export default function HiresSale(props: Props): React.JSX.Element {
  const { ulid, seller, hires, product } = props
  const currency = product?.price.currency ?? seller.currency

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [text, setText] = useState<string>(priceText(product?.price.amount ?? 0, currency))
  const [isSale, setIsSale] = useState<boolean>(!!hires)
  const [saleStatus, setSaleStatus] = useState<SaleStatus>(product?.status === ProductStatus.Stopped ? SaleStatus.Stopped : SaleStatus.OnSale)
  const [file, setFile] = useState<File | null>(null)
  const [fileHires, setFileHires] = useState<HiresOut | undefined>(undefined)

  const isAvailable = seller.isAvailable || !!hires
  const isEnabled = seller.isEnabled || !!hires
  const isSellable = isAvailable && isEnabled
  const selectedHires = file === null ? hires : fileHires

  const handleSale = () => setIsSale(!isSale)
  const handleSaleStop = () => setSaleStatus(saleStatus === SaleStatus.Stopped ? SaleStatus.OnSale : SaleStatus.Stopped)
  const handlePrice = (e: ChangeEvent<HTMLInputElement>) => setText(e.target.value)

  const handleFile = async (selected: File) => {
    setFile(selected)
    setFileHires(await flacHires(selected))
  }

  const handleSave = async () => {
    const price = priceAmount(text, currency)
    const error = hiresError(selectedHires, price)
    if (error) {
      handleToast(error, true)
      return
    }
    const request: HiresIn = file === null ? { price, saleStatus } : { price, saleStatus, hires: file }
    handleLoading(true)
    const ret = await putHires(ulid, request)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    setFile(null)
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAudio(ulid) })
    handleToast(Fetch.Save, false)
  }

  const handleStop = async () => {
    handleLoading(true)
    const ret = await deleteHires(ulid)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    setFile(null)
    setText('')
    setIsSale(false)
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAudio(ulid) })
    handleToast(Fetch.Delete, false)
  }

  return (
    <>
      <ToggleCard label={t('manage.form.sale')} isActive={isSale} disable={!isSellable || !!hires} onClick={isSellable && !hires ? handleSale : undefined} />
      {!isSellable && <PlanHint text={isAvailable ? t('manage.form.saleSellerHint') : t('manage.form.salePlanHint')} />}
      {isSale && (
        <VStack gap="4" className={style.hires}>
          <p className={style.hires_title}>{t('manage.hires.title')}</p>
          <InputFile label={t('manage.hires.file')} accept=".flac,audio/flac" onChange={handleFile} />
          <p className={style.hires_note}>{selectedHires ? hiresLabel(selectedHires) : t('manage.hires.fileHint')}</p>
          <Input label={t('manage.form.price', { currency })} type="number" name="hiresPrice" value={text} onChange={handlePrice} />
          {product && <ToggleCard label={t('manage.form.saleStop')} isActive={saleStatus === SaleStatus.Stopped} onClick={handleSaleStop} />}
          {product && <span>{t('manage.form.saleStopHint')}</span>}
          <HStack gap="4">
            <Button color="green" size="s" name={t('action.save')} loading={loading} onClick={handleSave} />
            {hires && <Button color="red" size="s" name={t('manage.hires.stop')} loading={loading} onClick={handleStop} />}
          </HStack>
        </VStack>
      )}
    </>
  )
}
