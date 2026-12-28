import { PaymentSellerPurchaseOut } from 'api/schema/payment'
import { Currency } from 'utils/constants/enum'
import { dateLocal, daysBefore, toDate } from 'utils/functions/datetime'

const priceDigits = (currency: Currency): number => new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 0

export const formatPrice = (amount: number, currency: Currency, locale: string): string => {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
  return format.format(amount / 10 ** priceDigits(currency))
}

export const amountText = (amount: number, currency: Currency): string => String(amount / 10 ** priceDigits(currency))

export const priceText = (amount: number, currency: Currency): string => (amount === 0 ? '' : String(amount / 10 ** priceDigits(currency)))

export const priceAmount = (text: string, currency: Currency): number => Math.round(Number(text) * 10 ** priceDigits(currency))

const BLOG_PRICE_MIN = 300
const BLOG_PRICE_MAX = 50000
const COMIC_PRICE_MIN = 300
const COMIC_PRICE_MAX = 5000
const PICTURE_PRICE_MIN = 300
const PICTURE_PRICE_MAX = 50000
const CHAT_PRICE_MIN = 500
const CHAT_PRICE_MAX = 50000
export const CHAT_SALE_GAP_DAYS = 30
export const PRICE_UNIT = 10

export const paidTextError = (paidText: string, price: number): string => {
  if (price < BLOG_PRICE_MIN || price > BLOG_PRICE_MAX) return 'error.priceRange'
  if (price % PRICE_UNIT !== 0) return 'error.priceUnit'
  if (paidText === '') return 'error.paidTextRequired'
  return ''
}

export const paidPagesError = (price: number, pageCount: number, freePages: number): string => {
  if (price < COMIC_PRICE_MIN || price > COMIC_PRICE_MAX) return 'error.comicPriceRange'
  if (price % PRICE_UNIT !== 0) return 'error.priceUnit'
  if (freePages < 0 || freePages >= pageCount) return 'error.freePagesRange'
  return ''
}

export const picturePriceError = (price: number): string => {
  if (price < PICTURE_PRICE_MIN || price > PICTURE_PRICE_MAX) return 'error.picturePriceRange'
  if (price % PRICE_UNIT !== 0) return 'error.priceUnit'
  return ''
}

export const chatPriceError = (price: number, publishedAt: Date, endsOn?: Date, saleEndsOn?: Date): string => {
  if (price < CHAT_PRICE_MIN || price > CHAT_PRICE_MAX) return 'error.chatPriceRange'
  if (price % PRICE_UNIT !== 0) return 'error.priceUnit'
  const published = dateLocal(publishedAt)
  const isBeforePublished = !!saleEndsOn && dateLocal(saleEndsOn) < published
  if (!endsOn) return isBeforePublished ? 'error.salePeriodBeforePublished' : ''
  const latest = daysBefore(endsOn, CHAT_SALE_GAP_DAYS)
  if (saleEndsOn && !isBeforePublished && saleEndsOn.getTime() <= latest.getTime()) return ''
  const today = dateLocal()
  if (dateLocal(latest) < (published > today ? published : today)) return 'error.salePeriodTooShort'
  if (!saleEndsOn) return 'error.salePeriodRequired'
  return isBeforePublished ? 'error.salePeriodBeforePublished' : 'error.salePeriodAfterPeriod'
}

export interface SaleWorkItem extends Omit<PaymentSellerPurchaseOut, 'amount'> {
  unitPrice: number
  count: number
  amount: number
}

export const saleWorkItems = (sales: PaymentSellerPurchaseOut[]): SaleWorkItem[] => {
  const works = new Map<string, SaleWorkItem>()
  for (const sale of sales) {
    const key = `${sale.mediaType}-${sale.ulid}`
    const work = works.get(key)
    if (!work) {
      works.set(key, { ...sale, unitPrice: sale.amount, count: 1 })
      continue
    }
    const isLatest = toDate(sale.createdAt).getTime() > toDate(work.createdAt).getTime()
    works.set(key, {
      ...work,
      unitPrice: isLatest ? sale.amount : work.unitPrice,
      count: work.count + 1,
      amount: work.amount + sale.amount,
      fee: work.fee + sale.fee,
      earning: work.earning + sale.earning,
      createdAt: isLatest ? sale.createdAt : work.createdAt,
    })
  }
  return [...works.values()].sort((a, b) => b.count - a.count)
}
