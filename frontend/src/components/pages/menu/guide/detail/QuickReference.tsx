import { Fragment } from 'react'
import { useGuide } from 'components/hooks/useGuide'
import GuideTable from './GuideTable'

export default function QuickReference(): React.JSX.Element {
  const pages = useGuide()
  const { tables = {} } = pages.quickReference

  return (
    <>
      {Object.entries(tables).map(([key, { title, head, rows }]) => (
        <Fragment key={key}>
          <h2>{title}</h2>
          <GuideTable head={Object.values(head)} rows={Object.values(rows).map((cells) => Object.values(cells))} />
        </Fragment>
      ))}
    </>
  )
}
