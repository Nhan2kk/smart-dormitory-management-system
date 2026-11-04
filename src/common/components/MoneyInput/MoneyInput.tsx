import { useLayoutEffect, useRef, type InputHTMLAttributes } from 'react'
import { caretAfterFormat, formatMoneyInput, parseMoneyInput } from '../../utils/money'

type MoneyInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type'
> & {
  value: number | null | undefined
  /** null khi ô bị xóa trống. */
  onChange: (value: number | null) => void
  /** Hiện hậu tố "đ" bên phải ô. */
  showUnit?: boolean
}

/** Ô nhập tiền VNĐ: tự nhóm hàng nghìn bằng dấu chấm khi gõ (vd 1.500.000), giữ nguyên vị trí con trỏ. */
export function MoneyInput({
  value,
  onChange,
  showUnit = true,
  className,
  ...rest
}: MoneyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const pendingCaret = useRef<number | null>(null)
  const text = formatMoneyInput(value)

  useLayoutEffect(() => {
    const input = inputRef.current
    if (input && pendingCaret.current !== null && document.activeElement === input) {
      input.setSelectionRange(pendingCaret.current, pendingCaret.current)
    }
    pendingCaret.current = null
  }, [text])

  return (
    <div className="relative w-full">
      <input
        {...rest}
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={text}
        onChange={(event) => {
          const raw = event.target.value
          const caret = event.target.selectionStart ?? raw.length
          const digitsBeforeCaret = raw
            .slice(0, caret)
            .replace(/\D/g, '')
            .replace(/^0+(?=\d)/, '').length
          const next = parseMoneyInput(raw)
          pendingCaret.current = caretAfterFormat(formatMoneyInput(next), digitsBeforeCaret)
          onChange(next)
        }}
        className={[className, showUnit ? 'pr-7' : ''].filter(Boolean).join(' ')}
      />
      {showUnit && (
        <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[12px] text-app-muted">
          đ
        </span>
      )}
    </div>
  )
}
