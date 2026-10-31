# Cập nhật giao diện quản lý 31/10/2026

## Các màn hình

- **Cơ sở vật chất → Loại phòng và bảng giá**: CRUD loại, giá hiện hành, thống kê toàn danh mục, preview tác động, điều chỉnh giá tức thì/có lịch, lịch sử và hủy lịch. Form sửa loại không đổi giá trực tiếp.
- **Phòng**: chọn/lọc loại phòng; giá, sức chứa, giường tầng lấy từ loại. Chi tiết kiểm tra điều kiện xóa, liệt kê lý do và gợi ý bảo trì. Chọn nhiều phòng để xóa các phòng hợp lệ. Phòng bị bảo trì được loại khỏi lựa chọn đăng ký.
- **Tòa/tầng**: khoảng giá thực tế chỉ đọc. Wizard tầng tạo tầng và phòng trong một API transaction, mỗi phòng có loại.
- **Cài đặt → Quản lý nhân viên** (ADMIN): tìm/lọc, hồ sơ chi tiết, tòa phụ trách, lần đăng nhập cuối, tạo/sửa, trạng thái, reset mật khẩu, phân quyền và xóa mềm. Mật khẩu tạm hiển thị một lần, có sao chép.
- **Tài sản/Phòng/Nhân viên → Nhập từ file**: tải mẫu và danh mục, đọc XLSX/CSV, preview, dry run bắt buộc trước khi nhập, kết quả từng dòng, tải Excel lỗi. Đọc hướng dẫn UPSERT vì ô trống có thể xóa trường tùy chọn.
- **AI**: thêm nguồn cấu hình, câu hỏi gợi ý, nhãn các bảng/chỉ số mới vi/en. Sinh viên có gợi ý giá phòng, giá điện nước và tài sản phòng mình.

Lỗi API đi qua `notify()`. Quyền menu/form dùng PermissionGate và guard hiện có; BE kiểm quyền lại. Ba bài Trợ giúp vi/en đã được thêm.

## Thành phần dùng chung

`SpreadsheetReader` dùng read-excel-file sẵn có và CSV parser có kiểm thử; `FacilityImportParser` chuẩn hóa tiêu đề/dòng/ngày, `FacilityImportDialog` dùng chung ba danh sách. `ManagementDialog` thống nhất hộp thoại; `PriceDisplay` hiển thị khoảng giá.

API và thứ tự migration được mô tả trong `FE_MANAGEMENT_UPDATES_INTEGRATION.md` của repo server. Cần migration/backfill đã duyệt trước khi đưa dữ liệu hiện hữu vào cơ chế giá thống nhất.

## Kiểm tra

```powershell
npm run lint
npm test
npm run build
```

Đã kiểm tra tự động; nghiệm thu giao diện với tài khoản và dữ liệu của đơn vị vẫn là bước triển khai. Build còn cảnh báo bundle lớn của ứng dụng hiện tại.
