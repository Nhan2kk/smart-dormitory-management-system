import { createContext } from 'react'

/**
 * Field đang nằm ngay trên thanh tìm kiếm (true) hay trong hộp thoại nâng cao (false). Trên thanh tìm
 * kiếm thì bỏ nhãn cho gọn; lựa chọn đầu tiên của mỗi ô đã nói rõ ý nghĩa ("Tất cả tòa nhà"...).
 */
export const InlineSearchFieldContext = createContext(false)
