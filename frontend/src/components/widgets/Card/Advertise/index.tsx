import { useTranslation } from 'react-i18next'
import { postAdvertiseView } from 'api/internal/advertise'
import { AdvertiseOut } from 'api/schema/advertise'
import { AdType } from 'utils/constants/enum'
import { isHttpsUrl } from 'utils/functions/validation'
import AvatarLink from 'components/parts/Avatar/Link'
import Card from 'components/parts/Card'
import CountStat from 'components/parts/Count/Stat'
import ExImage from 'components/parts/ExImage'
import HStack from 'components/parts/Stack/Horizontal'
import AdvertiseLabel from 'components/widgets/Card/Advertise/Label'
import CardName from 'components/widgets/Card/Name'
import CardTitle from 'components/widgets/Card/Title'
import style from './Advertise.module.scss'

interface Props {
  item: AdvertiseOut
}

export default function AdvertiseCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, title, url, image, type, viewCount, author } = item

  const { t } = useTranslation()

  const isAll = type === AdType.All
  const href = isHttpsUrl(url) ? url : undefined

  const handleView = () => postAdvertiseView(ulid)

  return (
    <Card className={style.card}>
      <div className={style.thumbnail_box}>
        <ExImage src={image} width="312" height="176" className={style.thumbnail} />
        <AdvertiseLabel label={isAll ? t('advertise.globalLabel') : t('advertise.channelLabel')} color={isAll ? 'orange' : 'green'} className={style.label} />
      </div>
      <HStack gap="6" align="start" className={style.content}>
        {author && <AvatarLink src={author.avatar} ulid={author.ulid} title={author.nickname} className={style.avatar} />}
        <a href={href} target="_blank" rel="noopener noreferrer" className={style.main} onClick={handleView}>
          <div className={style.info}>
            <CardTitle title={title} />
            <CardName>{author?.nickname ?? ''}</CardName>
            <CountStat type="view" count={viewCount} />
          </div>
        </a>
      </HStack>
    </Card>
  )
}
