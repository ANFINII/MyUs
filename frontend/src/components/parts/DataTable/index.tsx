import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import CheckBox from 'components/parts/Input/CheckBox'
import style from './DataTable.module.scss'

export interface Column<T> {
  key: string
  header: string
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  sortValue?: (row: T) => string | number
  cell: (row: T) => React.ReactNode
  className?: string
  headerClass?: string
  cellClass?: string
}

export interface TableSort {
  key?: string
  isAsc: boolean
  onChange: (key: string) => void
}

interface Props<T> {
  datas: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string
  sort?: TableSort
  selectable?: boolean
  selectedKeys?: Set<string>
  canSelect?: (row: T) => boolean
  onSelection?: (selectedKeys: Set<string>) => void
  footer?: React.ReactNode
  isPlain?: boolean
}

export default function DataTable<T>(props: Props<T>): React.JSX.Element {
  const { datas, columns, rowKey, sort, selectable, selectedKeys, canSelect, onSelection, footer, isPlain } = props

  const { t } = useTranslation()
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  const activeKey = sort ? sort.key : sortKey
  const isAsc = sort ? sort.isAsc : sortOrder === 'asc'

  const handleSort = (key: string) => {
    if (sort) {
      sort.onChange(key)
      return
    }
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
      return
    }
    setSortKey(key)
    setSortOrder('desc')
  }

  const sortedDatas = (() => {
    if (sort || sortKey === null) return datas
    const column = columns.find((c) => c.key === sortKey)
    if (!column || !column.sortValue) return datas
    const sortValue = column.sortValue
    const copied = [...datas]
    copied.sort((a, b) => {
      const va = sortValue(a)
      const vb = sortValue(b)
      if (va < vb) return sortOrder === 'asc' ? -1 : 1
      if (va > vb) return sortOrder === 'asc' ? 1 : -1
      return 0
    })
    return copied
  })()

  const sortMark = (key: string): string => {
    if (activeKey !== key) return ''
    return isAsc ? '↑' : '↓'
  }

  const selectableDatas = canSelect ? datas.filter(canSelect) : datas
  const isAllSelected = selectableDatas.length > 0 && selectedKeys?.size === selectableDatas.length
  const isPartSelected = !isAllSelected && (selectedKeys?.size ?? 0) > 0

  const handleSelectAll = () => {
    if (!onSelection) return
    if (isAllSelected) {
      onSelection(new Set())
      return
    }
    onSelection(new Set(selectableDatas.map((row) => rowKey(row))))
  }

  const handleSelectRow = (key: string) => {
    if (!onSelection || !selectedKeys) return
    const next = new Set(selectedKeys)
    if (next.has(key)) {
      next.delete(key)
    } else {
      next.add(key)
    }
    onSelection(next)
  }

  return (
    <div className={cx(style.data_table, isPlain && style.plain)}>
      <table className={style.table}>
        <thead className={style.thead}>
          <tr>
            {selectable && (
              <th className={cx(style.th, style.checkbox)}>
                <CheckBox className={style.check} checked={isAllSelected} isIndeterminate={isPartSelected} onChange={handleSelectAll} />
              </th>
            )}
            {columns.map((column) => (
              <th
                key={column.key}
                className={cx(
                  style.th,
                  column.className,
                  column.headerClass,
                  column.cellClass,
                  column.align === 'right' && style.th_right,
                  column.align === 'center' && style.th_center,
                )}
              >
                {column.sortable ? (
                  <button type="button" className={style.sort_button} onClick={() => handleSort(column.key)}>
                    {column.header}
                    <span className={style.sort_mark}>{sortMark(column.key)}</span>
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedDatas.map((row) => {
            const key = rowKey(row)
            return (
              <tr key={key} className={cx(style.tr, selectedKeys?.has(key) && style.selected)}>
                {selectable && (
                  <td className={cx(style.td, style.checkbox)}>
                    <CheckBox className={style.check} checked={selectedKeys?.has(key) ?? false} disabled={canSelect ? !canSelect(row) : false} onChange={() => handleSelectRow(key)} />
                  </td>
                )}
                {columns.map((column) => (
                  <td key={column.key} className={cx(style.td, column.className, column.cellClass)}>
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      {datas.length === 0 && <div className={style.empty}>{t('table.empty')}</div>}
      {footer}
    </div>
  )
}
