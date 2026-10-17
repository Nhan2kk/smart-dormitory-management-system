# Dashboard sinh viên dùng dữ liệu thật

Ngày triển khai: 17/10/2026. Phạm vi: `/student` trên web và hai phương thức POST tương thích ở server.

## Nguồn dữ liệu

| Khối | API / nguồn thật |
|---|---|
| Họ tên, MSSV, khoa, ngành, khóa, email, điện thoại, trạng thái | POST `/student/profile`, cùng mapper với màn Hồ sơ cá nhân |
| Phòng, giường, tầng, ngày hiệu lực, hạn ở | POST `/student/residency-records`, hồ sơ hiện tại của sinh viên đăng nhập |
| Số khoản chưa trả, số khoản quá hạn, tổng công nợ | POST `/student/debts/summary` |
| Ba khoản phải trả đầu tiên và số khoản còn lại | POST `/student/debts/search`, `group=outstanding`, `page=0`, `size=3` |
| Số thông báo chưa đọc | `NotificationProvider`, POST `/notifications/unread-count`, cập nhật theo luồng WebSocket sẵn có |
| Tiêu thụ điện/nước tháng này và biểu đồ 7 ngày | POST `/student/utilities`, lấy tháng hiện tại và tháng trước nếu khung 7 ngày đi qua đầu tháng |

Không còn import hoặc fallback tới mock dashboard. Xóa `student-dashboard.mock.ts`, các kiểu chỉ dùng
cho mock, và hook lưu trú riêng cũ. Không bổ sung API tổng hợp trùng lặp với các nghiệp vụ đã có.

Ô thời tiết 32°C giả được thay bằng số khoản chưa thanh toán thật. Không gọi dịch vụ thời tiết ngoài.
Nút hỗ trợ dẫn tới màn Yêu cầu; nút hồ sơ lưu trú, thông báo và thanh toán dẫn tới các màn thật.

## Quy tắc hiển thị

- Mỗi khối tải và báo lỗi độc lập. Có skeleton, thiếu quyền, dữ liệu rỗng và lỗi có nút thử lại.
  Một API lỗi không kéo theo dữ liệu giả hoặc làm mất các khối khác.
- Skeleton theo đúng cấu trúc từng card (avatar, dòng nhãn/giá trị, số thống kê, khoản tiền,
  tổng tiền, nút). Các vùng nội dung giữ kích thước khi tải/lỗi/có dữ liệu; danh sách khoản tiền
  dài cuộn trong vùng riêng. Tiêu đề và các nút tiện ích đã biết sẵn giữ nguyên.
- Biểu đồ có skeleton riêng gồm hai trục, lưới và 7 nhóm cột; cùng kích thước vùng vẽ với biểu đồ
  thật. Chú giải vẫn hiện trong lúc tải. Không dùng skeleton đoạn văn cho biểu đồ.
- Desktop từ 1280px: dashboard dùng đúng chiều cao vùng nội dung dưới topbar, chia ba hàng co giãn
  để xem trong một màn hình. Bỏ chiều cao tối thiểu cộng dồn; biểu đồ/skeleton cùng co theo card.
  Nội dung dài cuộn trong card, tổng tiền và nút thanh toán giữ ở cuối card. Mobile giữ cuộn tự nhiên
  và vùng biểu đồ cao 240px để đọc được các nhãn.
- Tên khoa/ngành và thông tin liên hệ dùng đúng dữ liệu API, không dịch như mã mock. Trường trống là —.
- Ngày trên hồ sơ là ngày hiệu lực lưu trú (có thể là chuyển phòng), không gọi nhầm là ngày nhận phòng.
- Hạn ở so với thời điểm thật theo giờ Việt Nam; đồng hồ được cập nhật mỗi phút và khi cửa sổ nhận focus.
- Điện nước là tổng của **cả phòng hiện tại**, không chia thành số đo cá nhân. Số đo thiếu là null/—;
  số đo 0 hợp lệ vẫn hiện 0. Không tạo cột 0 giả cho ngày chưa có mẫu.
- IoT ghi mốc cuối khoảng đo: mốc 00:00 thuộc ngày trước. Bỏ mốc tương lai, thời gian/số đo sai;
  không cộng trùng mốc giữa hai phản hồi tháng và không trộn dữ liệu hai phòng nếu chuyển trong lúc tải.
- Công nợ cá nhân dùng đúng nguồn của màn Công nợ. Hóa đơn điện nước theo phòng được xem riêng
  ở màn Điện nước; không gán toàn bộ nợ phòng thành nợ riêng của mỗi sinh viên.
- Refresh số đo theo luồng IoT; refresh lưu trú và công nợ theo thông báo nghiệp vụ liên quan.
- Các khối kiểm tra quyền trước khi gọi API. Server xác định sinh viên từ access token.

## Tương thích và triển khai

Server bổ sung POST ở `/student/profile` và `/student/residency-records`, giữ GET cũ cho các client
chưa chuyển đổi. Web dùng POST cho cả hai. Quyền và response giữ nguyên:

- Profile: STUDENT và `sinh_vien.xem`.
- Lưu trú: STUDENT và `ho_so_cu_tru.xem`; 404 khi không có hồ sơ ở hiện tại.

Cần deploy server có hai phương thức POST trước hoặc cùng lúc với web mới. Không cần migration DB.

## Kiểm thử

Kết quả 17/10/2026: build web thành công, lint phần thay đổi đạt, 13/13 test web và 10/10 test
server liên quan đạt. Chưa commit.

- `npm test`: ngày quá hạn, múi giờ Việt Nam, khoảng 7 ngày qua đầu tháng, mốc 00:00, dữ liệu thiếu
  khác số 0, mốc sai/tương lai và không cộng trùng/trộn hai phòng.
- Build TypeScript/Vite và ESLint cho các phần thay đổi.
- Server: test controller POST dùng danh tính đang đăng nhập thay cho studentId tự gửi;
  test hồ sơ lưu trú và thành viên giường dùng repository/service Mockito.
- Không chạy server, không nạp SpringBootTest hoặc truy cập Supabase thật. Chưa kiểm tra UI
  bằng phiên đăng nhập trên deploy.
