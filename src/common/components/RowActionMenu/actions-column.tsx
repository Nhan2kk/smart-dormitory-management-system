import type { ReactNode } from 'react'
import type { DataTableColumn, RowAction } from '../../types'
import { RowActionMenu } from './RowActionMenu'

type ActionsColumnOptions<T> = {
  header: ReactNode
  getActions: (row: T) => RowAction[]
  width?: number
}

/** Cột "Thao tác" chuẩn cho `DataTable`: ghim phải, căn giữa, hiển thị bằng `RowActionMenu`. */
export function createActionsColumn<T>({
  header,
  getActions,
  width = 76,
}: ActionsColumnOptions<T>): DataTableColumn<T> {
  return {
    key: 'actions',
    dataColumn: 'actions',
    header,
    align: 'center',
    width,
    render: (row) => (
      <div className="flex justify-center">
        <RowActionMenu actions={getActions(row)} />
      </div>
    ),
  }
}
