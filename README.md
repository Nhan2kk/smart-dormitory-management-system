<div align="center">
  <img src="src/assets/images/logo.png" alt="Smart Dormitory logo" width="90" />

# Smart Dormitory Management System

**Hệ thống quản lý ký túc xá thông minh**

Nền tảng hỗ trợ số hóa công tác quản lý sinh viên, phòng ở và hoạt động vận hành
trong ký túc xá.

Tiếng Việt · English &nbsp; | &nbsp; Light · Dark
</div>

---

## Giới thiệu

Smart Dormitory Management System là đồ án xây dựng hệ thống quản lý ký túc xá trên nền tảng web. Hệ thống giúp ban quản lý theo dõi thông tin sinh viên, tình trạng phòng, thiết bị IoT, cảnh báo, thanh toán và các hoạt động vận hành tại một nơi duy nhất.

Giao diện được thiết kế hiện đại, dễ sử dụng, hỗ trợ tiếng Việt và tiếng Anh, hoạt động tốt trên nhiều kích thước màn hình. Project hiện sử dụng dữ liệu mock để có thể trình diễn đầy đủ các luồng chính trước khi kết nối backend thực tế.

## Chức năng chính

### Tổng quan hệ thống

- Theo dõi tổng số sinh viên và tỷ lệ lấp đầy ký túc xá.
- Hiển thị doanh thu và số sự cố đang chờ xử lý.
- Biểu đồ theo dõi mức tiêu thụ điện và nước.
- Lọc biểu đồ theo ngày, tuần, tháng, năm hoặc khoảng thời gian tùy chọn.
- Bật hoặc tắt từng loại dữ liệu Điện/Nước.
- Theo dõi cảnh báo hệ thống và lịch sự kiện sắp tới.

### Quản lý sinh viên

- Xem danh sách và thông tin chi tiết sinh viên.
- Tìm kiếm theo mã sinh viên, họ tên hoặc email.
- Lọc sinh viên theo trạng thái và phòng ở.
- Thêm, cập nhật và xóa hồ sơ sinh viên.
- Kiểm tra dữ liệu nhập và cảnh báo mã sinh viên trùng.
- Phân trang danh sách sinh viên.

### Thông báo

- Hiển thị số lượng thông báo chưa đọc.
- Xem tiêu đề, nội dung và thời gian gửi thông báo.
- Hiển thị thời gian tương đối như “59 phút trước” hoặc “2 giờ trước”.
- Chuyển đến trang liên quan khi thông báo có đường dẫn.
- Hỗ trợ thông báo hệ thống không cần điều hướng.
- Đánh dấu từng thông báo hoặc toàn bộ thông báo là đã đọc.

### Giao diện và trải nghiệm

- Sidebar dùng chung có thể mở rộng hoặc thu gọn.
- Ghi nhớ trạng thái sidebar sau khi tải lại trang.
- Hỗ trợ giao diện sáng và tối.
- Chuyển đổi nhanh giữa tiếng Việt và tiếng Anh.
- Giao diện responsive cho desktop, tablet và mobile.
- Dashboard được tối ưu để hiển thị trong một màn hình desktop.
- Biểu đồ có animation, tooltip và hiệu ứng hover.

### Các phân hệ đang phát triển

- Quản lý sơ đồ phòng và tòa nhà.
- Theo dõi thiết bị IoT.
- Cảnh báo và xử lý sự cố bằng AI.
- Quản lý thanh toán.
- Quản lý bưu kiện.
- Báo cáo và thống kê hệ thống.
- Đăng nhập và phân quyền người dùng.

## Công nghệ sử dụng

| Công nghệ         | Vai trò                                                |
| ----------------- | ------------------------------------------------------ |
| React             | Xây dựng giao diện người dùng                          |
| TypeScript        | Kiểm soát kiểu dữ liệu và tăng độ an toàn của mã nguồn |
| Vite              | Khởi chạy và đóng gói ứng dụng                         |
| Tailwind CSS      | Thiết kế giao diện và responsive layout                |
| React Router      | Quản lý route và điều hướng                            |
| i18next           | Hỗ trợ tiếng Việt và tiếng Anh                         |
| Recharts          | Hiển thị biểu đồ và dữ liệu thống kê                   |
| Lucide React      | Bộ icon dùng trong hệ thống                            |
| ESLint & Prettier | Kiểm tra và định dạng mã nguồn                         |

## Các trang hiện có

| Trang        | Đường dẫn      | Trạng thái                                |
| ------------ | -------------- | ----------------------------------------- |
| Dashboard    | `/dashboard`   | Hoàn thiện giao diện và dữ liệu mẫu       |
| Sinh viên    | `/students`    | Hoàn thiện luồng quản lý bằng dữ liệu mẫu |
| Sơ đồ phòng  | `/rooms`       | Đang phát triển                           |
| Thiết bị IoT | `/iot-devices` | Đang phát triển                           |
| Cảnh báo AI  | `/ai-alerts`   | Đang phát triển                           |
| Thanh toán   | `/payments`    | Đang phát triển                           |
| Bưu kiện     | `/packages`    | Đang phát triển                           |
| Báo cáo      | `/reports`     | Đang phát triển                           |

## Chạy project

Yêu cầu: Node.js 20.19 trở lên và npm.

```bash
git clone <repository-url>
cd smart-dormitory-management-system
npm install
npm run dev
```

Sau khi khởi chạy, truy cập địa chỉ Vite hiển thị trên terminal, thông thường là:

```text
http://localhost:5173
```

## Kiểm tra project

```bash
npm run format:check
npm run lint
npm run build
```

> Project đang sử dụng mock data nên có thể chạy và trải nghiệm giao diện mà không cần backend. Dữ liệu chỉnh sửa trong phiên làm việc sẽ trở về trạng thái ban đầu khi tải lại trang.

---

<div align="center">
  <strong>Smart Dormitory Management System</strong><br />
  <sub>Graduation Project · Hệ thống quản lý ký túc xá thông minh</sub>
</div>
