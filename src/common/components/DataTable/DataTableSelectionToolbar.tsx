import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DataTableSelectionAction } from '../../types'

type Props = {
  selectedKeys: (string | number)[]
  onClear: () => void
  actions?: DataTableSelectionAction[]
}

export function DataTableSelectionToolbar({ selectedKeys, onClear, actions = [] }: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (event.target instanceof Element && !event.target.closest('[data-table-bulk-actions]')) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  if (selectedKeys.length === 0) return null

  return (
    <div className="flex min-w-max items-center gap-2">
      <span className="text-app font-medium whitespace-nowrap">
        {t('dataTable.selectedCount', { count: selectedKeys.length })}
      </span>
      <button
        type="button"
        className="text-primary whitespace-nowrap hover:underline"
        onClick={onClear}
      >
        {t('dataTable.clearSelection')}
      </button>
      {actions.length === 1 && (
        <button
          type="button"
          className="border-app-border text-app whitespace-nowrap rounded-md border px-2 py-1 hover:bg-secondary/20"
          onClick={() => actions[0].onClick(selectedKeys)}
        >
          {actions[0].label}
        </button>
      )}
      {actions.length > 1 && (
        <div
          className="relative"
          data-table-bulk-actions
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onKeyDown={(event) => { 
            if (event.key === 'Escape') setOpen(false)
          }}
        >
          <button
            type="button"
            className="border-app-border text-app flex items-center gap-1 rounded-md border px-2 py-1 hover:bg-secondary/20"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {t('dataTable.actions')} <ChevronDown size={14} />
          </button>
          {open && (
            <div className="border-app-border bg-surface absolute top-full right-0 z-30 min-w-40 rounded-md border p-1 shadow-lg">
              {actions.map((action) => (
                <button
                  key={action.key}
                  type="button"
                  className="text-app hover:bg-surface-muted block w-full rounded px-2 py-1.5 text-left"
                  onClick={() => {
                    action.onClick(selectedKeys)
                    setOpen(false)
                  }}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
