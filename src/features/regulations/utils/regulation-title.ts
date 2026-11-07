/**
 * Tiêu đề văn bản hiển thị cho sinh viên. Văn bản tải lên hàng loạt có thể mang tiêu đề dạng tên tệp
 * ("12-hoi-dap-thuong-gap"): bỏ số thứ tự đầu, đổi gạch nối thành khoảng trắng và viết hoa chữ đầu.
 */
export function readableRegulationTitle(title: string): string {
  const trimmed = title.trim()
  if (/\s/.test(trimmed) || !/[-_]/.test(trimmed)) return trimmed
  const words = trimmed
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/^\d+[-_.]+/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
  return words ? words.charAt(0).toLocaleUpperCase('vi') + words.slice(1) : trimmed
}
