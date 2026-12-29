import { Fragment } from 'react'
import { useGuide } from 'components/hooks/useGuide'
import style from './Detail.module.scss'

export default function QuickReference(): React.JSX.Element {
  const pages = useGuide()
  const { tables = {} } = pages.quickReference

  return (
    <div className={style.reference}>
      {Object.entries(tables).map(([key, { title, head, rows }]) => (
        <Fragment key={key}>
          <h2>{title}</h2>
          <div className={style.table_box}>
            <table>
              <thead>
                <tr>
                  {Object.entries(head).map(([column, text]) => (
                    <th key={column} scope="col">
                      {text}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(rows).map(([row, cells]) => (
                  <tr key={row}>
                    {Object.entries(cells).map(([column, text]) => (
                      <td key={column} data-label={head[column]}>
                        {text}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Fragment>
      ))}
    </div>
  )
}
