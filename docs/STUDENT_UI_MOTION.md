# Hiệu ứng UI sinh viên

Ngày cập nhật: 17/10/2026.

## Phạm vi

Tiếp tục phần đang làm: skeleton lúc tải nội dung, số chạy ở tổng tiền/chỉ số, thẻ hiện so le và
timeline xuất hiện theo thứ tự. Dùng component React/CSS trong dự án, không thêm thư viện hiệu ứng.
Không có mã từ Lucian được sao chép trong lượt triển khai tiếp nối này.

## Áp dụng

- Công nợ: skeleton bảng và thẻ thống kê, tổng tiền chạy số.
- Điện nước: skeleton các khối khi tải tháng, số tiêu thụ và chi phí chạy số, thẻ xuất hiện so le.
- Yêu cầu sinh viên: skeleton bảng/thống kê và chi tiết; lịch sử xử lý hiện dần theo thứ tự.
- Hồ sơ lưu trú sinh viên: skeleton bảng lịch sử.
- Đăng ký KTX, nhận phòng, hồ sơ cá nhân: skeleton khi tải dữ liệu ban đầu.
- Đăng ký KTX dùng khung tải riêng `DormRegistrationSkeleton`: tiêu đề, banner đợt, 5 bước,
  bộ chọn tòa/tầng, bảng phòng và phân trang, sơ đồ cụm giường, thông tin đăng ký/thời hạn/tổng tiền,
  hai nút thanh toán và ghi chú. Khung tải và màn thật dùng chung `RegistrationContentLayout`,
  giữ kích thước 3 cột và vùng chiều cao trên desktop; nội dung mobile cuộn theo bố cục thật.
- Trang chủ: các khối hiện so le, khối lưu trú có skeleton trong lúc chờ API.
- Timeline hóa đơn điện nước: nút mốc xuất hiện so le, đoạn đã qua hiện dần, vòng nhắc mốc kế tiếp
  chạy ba lần. Nhãn và màu phân biệt trạng thái vẫn hiện đầy đủ khi tắt hiệu ứng.

## Quy tắc

- `DataTable` chỉ dùng skeleton khi được truyền `loadingVariant="skeleton"`; mặc định giữ cách tải cũ.
- Số chạy chỉ dùng trong ô tổng hợp; số tiền của từng hóa đơn, QR và nội dung xác nhận thanh toán
  hiển thị ngay giá trị chính xác.
- `prefers-reduced-motion` tắt shimmer, trượt và timeline. `AnimatedNumber` theo dõi cả thay đổi
  tùy chọn này khi trang đang mở. Trình đọc màn hình nhận giá trị cuối, không đọc số trung gian.
- Skeleton dùng xám trung tính (#e5e5e5 ở theme sáng, #404040 ở theme tối), không lấy màu nền phụ
  có sắc xanh của thương hiệu. Chỉ các khối placeholder dùng xám; nền và viền card giữ màu hệ thống.
- Placeholder bảng có nhãn tải cho trình đọc màn hình; không hiện trạng thái rỗng khi đang tải.
- Các hiệu ứng so le kết thúc với `animation-fill-mode: backwards` để không giữ transform sau đó.
- Trang chat, các thao tác gửi/thanh toán và các thông báo lỗi giữ hành vi sẵn có.

## Xác minh

Build TypeScript/Vite thành công, ESLint cho các phần liên quan đạt và 6/6 test ngày ở web đạt.
Chưa kiểm tra giao diện bằng phiên đăng nhập trên deploy. Cần quan sát thêm ở desktop/mobile,
sáng/tối, tải chậm và khi bật giảm chuyển động trước khi kết luận kiểm thử giao diện hoàn tất.
