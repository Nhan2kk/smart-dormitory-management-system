# Cập nhật giao diện quản lý 31/10/2026

## Các màn hình

- **Phòng**: giá, sức chứa, giường tầng vẫn sửa trực tiếp trên phòng như cũ. Chi tiết kiểm tra điều kiện xóa, liệt kê lý do và gợi ý bảo trì. Chọn nhiều phòng để xóa các phòng hợp lệ. Phòng bị bảo trì được loại khỏi lựa chọn đăng ký.
- **Quản lý người dùng → Nhân viên** (ADMIN): tìm/lọc, hồ sơ chi tiết, tòa phụ trách, lần đăng nhập cuối, tạo/sửa, trạng thái, reset mật khẩu, phân quyền và xóa mềm. Mật khẩu tạm hiển thị một lần, có sao chép. Nhóm Quản lý người dùng trên menu chính gồm Sinh viên và Nhân viên.
- **Tài sản/Phòng/Nhân viên → Nhập từ file**: tải mẫu và danh mục, đọc XLSX/CSV, preview, dry run bắt buộc trước khi nhập, kết quả từng dòng, tải Excel lỗi. Đọc hướng dẫn UPSERT vì ô trống có thể xóa trường tùy chọn.
- **AI**: thêm nguồn cấu hình, câu hỏi gợi ý, nhãn các bảng/chỉ số mới vi/en. Sinh viên có gợi ý giá điện nước, quy định hiện hành và tài sản phòng mình.

Lỗi API đi qua `notify()`. Quyền menu/form dùng PermissionGate và guard hiện có; BE kiểm quyền lại. Hai bài Trợ giúp vi/en đã được thêm.

## Thành phần dùng chung

`SpreadsheetReader` dùng read-excel-file sẵn có và CSV parser có kiểm thử; `FacilityImportParser` chuẩn hóa tiêu đề/dòng/ngày, `FacilityImportDialog` dùng chung ba danh sách. `ManagementDialog` thống nhất hộp thoại.

API và thứ tự migration được mô tả trong `FE_MANAGEMENT_UPDATES_INTEGRATION.md` của repo server. Bản cập nhật này không thay đổi cách tính giá phòng.

## Kiểm tra

```powershell
npm run lint
npm test
npm run build
```

Đã kiểm tra tự động; nghiệm thu giao diện với tài khoản và dữ liệu của đơn vị vẫn là bước triển khai. Build còn cảnh báo bundle lớn của ứng dụng hiện tại.
