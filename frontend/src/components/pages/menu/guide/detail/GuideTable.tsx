import style from './Detail.module.scss'

interface Props {
  head: readonly string[]
  rows: readonly (readonly string[])[]
}

export default function GuideTable(props: Props): React.JSX.Element {
  const { head, rows } = props

  return (
    <div className={style.table_box}>
      <table className={style.guide_table}>
        <thead>
          <tr>
            {head.map((text) => (
              <th key={text} scope="col">
                {text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells) => (
            <tr key={cells[0]}>
              {cells.map((text, index) => (
                <td key={head[index]} data-label={head[index]}>
                  {text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
