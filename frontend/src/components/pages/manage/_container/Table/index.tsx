import DataTable, { Column } from 'components/parts/DataTable'
import Pagination from 'components/parts/Pagination'
import style from './Table.module.scss'

interface Props<T> {
  table: {
    datas: T[]
    columns: Column<T>[]
    rowKey: (row: T) => string
  }
  selection: {
    keys: Set<string>
    canSelect?: (row: T) => boolean
    onChange: (keys: Set<string>) => void
  }
  pagination?: {
    current: number
    total: number
    onChange: (page: number) => void
  }
}

export default function ManageTable<T>(props: Props<T>): React.JSX.Element {
  const { table, selection, pagination } = props

  return (
    <div className={style.manage}>
      <DataTable
        datas={table.datas}
        columns={table.columns}
        rowKey={table.rowKey}
        selectable
        selectedKeys={selection.keys}
        canSelect={selection.canSelect}
        onSelection={selection.onChange}
        footer={pagination && <Pagination currentPage={pagination.current} totalPages={pagination.total} margin="mv_16" onChange={pagination.onChange} />}
      />
    </div>
  )
}
