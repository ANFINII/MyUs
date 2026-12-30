import { GuideGroupKey } from 'utils/constants/guide'
import IconAdvertise from 'components/parts/Icon/Advertise'
import IconAi from 'components/parts/Icon/Ai'
import IconAward from 'components/parts/Icon/Award'
import IconBell from 'components/parts/Icon/Bell'
import IconChart from 'components/parts/Icon/Chart'
import IconCredit from 'components/parts/Icon/Credit'
import IconDownload from 'components/parts/Icon/Download'
import IconEdit from 'components/parts/Icon/Edit'
import IconGlobe from 'components/parts/Icon/Globe'
import IconGrid from 'components/parts/Icon/Grid'
import IconHeart from 'components/parts/Icon/Heart'
import IconLayers from 'components/parts/Icon/Layers'
import IconList from 'components/parts/Icon/List'
import IconPerson from 'components/parts/Icon/Person'
import IconPlay from 'components/parts/Icon/Play'
import IconSearch from 'components/parts/Icon/Search'
import IconToggle from 'components/parts/Icon/Toggle'

interface Props {
  group: GuideGroupKey
  size: string
}

export default function GuideGroupIcon(props: Props): React.JSX.Element {
  const { group, size } = props

  switch (group) {
    case 'user':
      return <IconPerson size={size} type="base" />
    case 'setting':
      return <IconToggle size={size} type="off" />
    case 'basic':
      return <IconSearch size={size} />
    case 'browse':
      return <IconPlay size={size} type="play" />
    case 'buy':
      return <IconDownload size={size} />
    case 'media':
      return <IconGrid size={size} />
    case 'collect':
      return <IconLayers size={size} />
    case 'connect':
      return <IconHeart size={size} type="off" />
    case 'record':
      return <IconBell size={size} />
    case 'plan':
      return <IconAward size={size} />
    case 'post':
      return <IconEdit size={size} />
    case 'manage':
      return <IconList size={size} />
    case 'analytics':
      return <IconChart size={size} />
    case 'sale':
      return <IconCredit size={size} />
    case 'membership':
      return <IconPerson size={size} type="check" />
    case 'advertise':
      return <IconAdvertise size={size} />
    case 'stripe':
      return <IconGlobe size={size} />
    case 'aiCompany':
      return <IconAi size={size} />
  }
}
