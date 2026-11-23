export const managementHelpVi = {
  employees: {
    title: 'Quản lý nhân viên',
    steps: [
      'Quản trị viên mở Quản lý người dùng → Nhân viên trên menu chính.',
      'Tạo nhân viên với mã nhân viên, họ tên và vai trò; để trống mã thì hệ thống tự sinh. Có thể nhập hàng loạt từ file Excel: mã đã có thì cập nhật, mã mới thì thêm mới.',
      'Nhân viên đăng nhập bằng mã nhân viên với mật khẩu mặc định 123456789 và nên đổi mật khẩu ngay.',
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
  employees: {
    title: 'Employee management',
    steps: [
      'An administrator opens User management → Employees in the main menu.',
      'Create an employee with an employee code, full name and role; leave the code blank to auto-generate it. Bulk import from Excel updates existing codes and adds new ones.',
      'Employees sign in with their employee code and the default password 123456789, then change it.',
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
