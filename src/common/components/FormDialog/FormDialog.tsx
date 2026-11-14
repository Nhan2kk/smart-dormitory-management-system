import { X } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../Button/button'
import { DetailDialog } from '../DetailDialog'

/** Lớp cho ô nhập/textarea trong popup form (cùng kiểu với popup thêm sinh viên). */
export const formInputClass = 'form-input text-[13px]'

type FormDialogProps = {
  title: string
  onClose: () => void
  onSubmit: () => void
  submitLabel: string
  saving?: boolean
  /** Ghi chú nhỏ bên trái footer (ví dụ quy tắc tài khoản đăng nhập). */
  note?: ReactNode
  /** Số cột tối đa của lưới ô nhập trên màn hình lớn. */
  columns?: 1 | 2 | 3
  children: ReactNode
}

const GRID_COLUMNS = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
} as const

/** Popup form chuẩn của trang quản trị: tiêu đề, lưới ô nhập cuộn được, footer có ghi chú và nút Hủy/Lưu. */
export function FormDialog({
  title,
  onClose,
  onSubmit,
  submitLabel,
  saving = false,
  note,
  columns = 3,
  children,
}: FormDialogProps) {
  const { t } = useTranslation()
  const close = saving ? () => {} : onClose
  return (
    <DetailDialog title={title} onClose={close}>
      <form
        className="flex max-h-[90vh] w-full max-w-3xl min-h-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-app-border px-5 py-4">
          <h2 className="text-app text-[18px] font-semibold">{title}</h2>
          <button
            type="button"
            onClick={close}
            disabled={saving}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-2"
          >
            <X size={18} />
          </button>
        </header>

        <div
          className={`app-scrollbar grid min-h-0 flex-1 gap-x-4 gap-y-3 overflow-y-auto px-5 py-4 ${GRID_COLUMNS[columns]}`}
        >
          {children}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-app-border px-5 py-3">
          <p className="text-app-muted text-[12px]">{note}</p>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={close} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="sidebar" disabled={saving}>
              {submitLabel}
            </Button>
          </div>
        </footer>
      </form>
    </DetailDialog>
  )
}

/** Tiêu đề nhóm ô nhập, chiếm trọn một hàng của lưới. */
export function FormSection({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-sidebar-tone col-span-full border-b border-app-border pb-1.5 text-[13px] font-semibold first:mt-0 mt-2">
      {children}
    </h3>
  )
}

/** Nhãn + ô nhập; `required` thêm dấu * đỏ, `wide` chiếm hai cột, `full` chiếm trọn hàng. */
export function FormField({
  label,
  required = false,
  wide = false,
  full = false,
  children,
}: {
  label: string
  required?: boolean
  wide?: boolean
  full?: boolean
  children: ReactNode
}) {
  const span = full ? 'col-span-full' : wide ? 'sm:col-span-2 lg:col-span-2' : ''
  return (
    <label className={`flex flex-col gap-1 text-[13px] ${span}`}>
      <span className="text-app font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
      </span>
      {children}
    </label>
  )
}
