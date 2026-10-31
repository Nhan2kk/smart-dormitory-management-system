export const managementHelpVi = {
  'room-pricing': {
    title: 'Loại phòng và điều chỉnh giá',
    steps: [
      'Mở Cơ sở vật chất → Loại phòng và bảng giá; tạo loại với sức chứa, cấu hình giường và giá tháng.',
      'Khi tạo hoặc sửa phòng, chọn loại phòng để lấy sức chứa và giá thống nhất.',
      'Chọn Điều chỉnh giá, nhập giá mới, ngày hiệu lực và lý do rồi xem tác động.',
      'Xác nhận và theo dõi lịch sử. Có thể hủy thay đổi đang chờ áp dụng trước khi được xử lý.',
    ],
    note: 'Giá mới áp dụng cho mọi phòng cùng loại. Đơn đăng ký và yêu cầu chuyển phòng đã chốt giá được giữ nguyên; không nhập giá riêng tại tòa, tầng hoặc phòng.',
    question: 'Điều chỉnh giá phòng 6 người có ảnh hưởng hồ sơ đã chốt không?',
  },
  employees: {
    title: 'Quản lý nhân viên',
    steps: [
      'Quản trị viên mở Cài đặt hệ thống → Quản lý nhân viên.',
      'Tạo tài khoản với tên đăng nhập, họ tên, chức vụ, vai trò và các tòa phụ trách.',
      'Sao chép mật khẩu tạm được hiển thị một lần và bàn giao riêng cho nhân viên.',
      'Dùng menu để sửa hồ sơ, đổi trạng thái, phân quyền, đặt lại mật khẩu hoặc xóa mềm tài khoản.',
    ],
    note: 'Tòa phụ trách hỗ trợ phân công và lọc, không tự giới hạn quyền. Không được xóa chính mình hoặc khóa/xóa quản trị viên hoạt động cuối cùng.',
    question: 'Quản trị viên tạo và khóa tài khoản nhân viên như thế nào?',
  },
  'facility-import': {
    title: 'Nhập danh sách tài sản và phòng',
    steps: [
      'Mở Quản lý tài sản hoặc Quản lý phòng, chọn Nhập từ file và tải file mẫu.',
      'Điền cột bắt buộc; dùng sheet Danh mục để tra tòa, tầng, phòng và mã loại phòng.',
      'Chọn file Excel hoặc CSV, chọn chỉ tạo mới hoặc cập nhật theo mã, rồi xem trước dữ liệu.',
      'Bấm Kiểm tra dữ liệu, xem lỗi theo dòng, sau đó nhập các dòng hợp lệ và tải file lỗi nếu cần.',
    ],
    note: 'Mỗi lần tối đa 1000 dòng, hỗ trợ UTF-8 BOM và dấu phân cách CSV phẩy/chấm phẩy. Phòng lấy giá và số giường theo loại; kiểm tra trước không lưu dữ liệu.',
    question: 'Tôi có thể nhập danh sách cơ sở vật chất từ Excel như thế nào?',
  },
}
export const managementHelpEn = {
  'room-pricing': {
    title: 'Room types and price changes',
    steps: [
      'Open Facilities → Room types and pricing; create a type with capacity, bed layout and monthly price.',
      'Choose a room type when creating or editing a room to use its capacity and consistent price.',
      'Choose Change price, enter the new price, effective date and reason, then preview the impact.',
      'Confirm and review the history. Scheduled changes can be cancelled before they are processed.',
    ],
    note: 'New prices apply to every room of the same type. Confirmed registration and transfer prices are preserved; building, floor and room prices are no longer entered separately.',
    question: 'Does changing a room type price affect existing confirmed records?',
  },
  employees: {
    title: 'Employee management',
    steps: [
      'An administrator opens System settings → Employee management.',
      'Create an account with a username, full name, position, role and assigned buildings.',
      'Copy the temporary password displayed once and deliver it privately to the employee.',
      'Use the action menu to edit, change status, manage permissions, reset the password or soft-delete the account.',
    ],
    note: 'Assigned buildings help with assignments and filtering, and do not automatically restrict permissions. You cannot delete yourself or remove the last active administrator.',
    question: 'How does an administrator create and disable employee accounts?',
  },
  'facility-import': {
    title: 'Import assets and rooms',
    steps: [
      'Open Assets or Rooms, choose Import file and download the template.',
      'Fill required columns; use the Reference sheet to find buildings, floors, rooms and room type codes.',
      'Select an Excel or CSV file, choose create-only or update-by-code, and preview the rows.',
      'Validate the data, review row errors, import valid rows and download the error workbook if needed.',
    ],
    note: 'Up to 1000 rows per import, including UTF-8 BOM and comma/semicolon CSV. Room prices and beds come from their type; validation does not save data.',
    question: 'How can I import a facility list from Excel?',
  },
}
