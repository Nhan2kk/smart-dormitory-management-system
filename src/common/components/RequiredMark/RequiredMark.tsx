/**
 * Dấu * đỏ cạnh nhãn của ô bắt buộc. Trình đọc màn hình bỏ qua dấu này: tính bắt buộc đã được báo qua
 * thuộc tính `required` / `aria-required` của chính ô nhập.
 */
export function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-danger">
      {' *'}
    </span>
  )
}
