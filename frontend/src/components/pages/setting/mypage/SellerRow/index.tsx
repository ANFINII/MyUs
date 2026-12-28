import { useTranslation } from 'react-i18next'
import { postPaymentSellerOnboard } from 'api/internal/payment'
import { PaymentSellerOut } from 'api/schema/payment'
import { usePayment } from 'components/hooks/usePayment'
import Button from 'components/parts/Button'
import HStack from 'components/parts/Stack/Horizontal'
import TableRow from 'components/parts/Table/Row'

interface Props {
  seller: PaymentSellerOut
}

export default function SellerRow(props: Props): React.JSX.Element {
  const { seller } = props

  const { t } = useTranslation()
  const { loading, handlePayment } = usePayment()

  const handleSellerOnboard = () => handlePayment((locale) => postPaymentSellerOnboard({ locale }))

  return (
    <TableRow label={t('setting.mypage.seller')} isIndent>
      {seller.isEnabled && t('setting.mypage.sellerEnabled')}
      {!seller.isEnabled && !seller.canRegister && t('error.sellerCountryUnavailable')}
      {!seller.isEnabled && seller.canRegister && (
        <HStack justify="between" gap="8">
          {seller.isRegistered ? t('setting.mypage.sellerPending') : t('setting.mypage.sellerNone')}
          <Button
            name={seller.isRegistered ? t('setting.mypage.sellerContinue') : t('setting.mypage.sellerRegister')}
            color="blue"
            size="s"
            loading={loading}
            onClick={handleSellerOnboard}
          />
        </HStack>
      )}
    </TableRow>
  )
}
