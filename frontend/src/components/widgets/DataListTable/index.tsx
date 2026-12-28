import DataTable, { Column, TableSort } from 'components/parts/DataTable'
import Pagination from 'components/parts/Pagination'

interface Props<T> {
  table: {
    datas: T[]
    columns: Column<T>[]
    rowKey: (row: T) => string
    sort?: TableSort
  }
  selection?: {
    keys: Set<string>
    canSelect?: (row: T) => boolean
    onChange: (keys: Set<string>) => void
  }
  pagination?: {
    current: number
    total: number
    onChange: (page: number) => void
  }
  isPlain?: boolean
}

export default function DataListTable<T>(props: Props<T>): React.JSX.Element {
  const { table, selection, pagination, isPlain } = props

  return (
    <DataTable
      datas={table.datas}
      columns={table.columns}
      rowKey={table.rowKey}
      sort={table.sort}
      selectable={!!selection}
      selectedKeys={selection?.keys}
      canSelect={selection?.canSelect}
      onSelection={selection?.onChange}
      footer={pagination && <Pagination currentPage={pagination.current} totalPages={pagination.total} margin="mv_16" onChange={pagination.onChange} />}
      isPlain={isPlain}
    />
  )
}
