# Tài liệu Tích hợp Frontend: Luồng Đăng Ký KTX & Thanh Toán Sau (Pay Later)

Tài liệu này chi tiết hóa cách hệ thống Frontend (FE) tích hợp các API đăng ký chỗ ở KTX và xử lý luồng **Thanh toán sau (Pay Later)** với thời hạn giữ chỗ 24 tiếng.

---

## 1. Cấu Trúc Dữ Liệu (TypeScript Interfaces)

```typescript
// Trạng thái đơn đăng ký
export type RegistrationStatus =
  | 'PENDING_PAYMENT' // Đang chờ thanh toán (Giữ chỗ 24h)
  | 'PAID' // Đã thanh toán (Chờ hệ thống/nhân viên hoàn tất)
  | 'APPROVED' // Đã hoàn tất đăng ký & cấp phòng
  | 'REJECTED' // Đã bị từ chối
  | 'CANCELLED' // Sinh viên tự hủy đơn
  | 'EXPIRED' // Quá 24h chưa thanh toán (Hệ thống tự hủy & nhả giường)

// Chu kỳ lưu trú
export type PricingPeriod = '6months' | '1year'

// Đơn đăng ký KTX trả về từ API
export interface RegistrationResponse {
  id: string // Mã đơn (vd: REG20260912001 hoặc UUID)
  studentId: string // Mã/ID sinh viên
  buildingId: string // ID Tòa
  buildingName: string // Tên Tòa
  floorId: string // ID Tầng
  floorName: string // Tên Tầng
  roomId: string // ID Phòng
  roomCode: string // Mã Phòng
  bedId: string // ID Giường
  bedCode: string // Mã Giường
  pricingPeriod: PricingPeriod // Chu kỳ (6months / 1year)
  totalAmount: number // Tổng số tiền phải thanh toán (VND)
  status: RegistrationStatus // Trạng thái đơn
  paymentDeadline: string // Thời điểm hết hạn thanh toán (ISO 8601 UTC)
  processedNote?: string | null
  processedBy?: string | null
  processedAt?: string | null
  createdAt: string
  updatedAt: string
}

// Request Payload tạo đơn đăng ký
export interface CreateRegistrationPayload {
  buildingId: string
  floorId: string
  roomId: string
  bedId: string
  pricingPeriod: PricingPeriod
}
```

---

## 2. Chi Tiết Các API Tích Hợp

### 2.1. Tạo đơn đăng ký chỗ ở KTX

Sinh viên chọn Tòa, Tầng, Phòng, Giường và Chu kỳ thuê, sau đó ấn **"Đăng ký"**.

- **Endpoint:** `POST /registrations`
- **Auth Header:** `Bearer <student_access_token>`
- **Request Body:**

```json
{
  "buildingId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "floorId": "3fa85f64-5717-4562-b3fc-2c963f66afa7",
  "roomId": "3fa85f64-5717-4562-b3fc-2c963f66afa8",
  "bedId": "3fa85f64-5717-4562-b3fc-2c963f66afa9",
  "pricingPeriod": "6months"
}
```

- **Phản hồi (200 OK):** Đối tượng `RegistrationResponse` với `status: "PENDING_PAYMENT"`.
- **Mã lỗi phổ biến:**
  - `409 Conflict`: "Bạn đã có 1 đăng ký KTX đang hoạt động" hoặc "Giường đã được chọn bởi sinh viên khác".
  - `400 Bad Request`: Thông tin Tòa/Tầng/Phòng/Giường không hợp lệ.

---

### 2.2. Kiểm tra đơn đăng ký hiện tại (Check Status & Timer)

Khi sinh viên vào lại trang Đăng ký KTX hoặc trang Cá nhân, FE gọi API này để lấy thông tin đơn và hiển thị đồng hồ đếm ngược.

- **Endpoint:** `GET /registrations/me`
- **Auth Header:** `Bearer <student_access_token>`
- **Phản hồi (200 OK):** Trả về đối tượng `RegistrationResponse` gần nhất.
- **Phản hồi (404 Not Found):** Sinh viên chưa từng tạo đơn đăng ký nào.

> [!NOTE]
> Backend thực hiện **Lazy Expiration**: Nếu thời gian hiện tại đã vượt quá `paymentDeadline`, khi FE gọi API này, Backend sẽ tự động đổi `status` thành `"EXPIRED"`, nhả giường về trạng thái sẵn sàng (`AVAILABLE`) và trả về `status: "EXPIRED"`.

---

### 2.3. Sinh viên thực hiện thanh toán (Pay Later Action)

Sinh viên ấn nút **"Thanh toán ngay"** trên giao diện chi tiết đơn.

- **Endpoint:** `POST /registrations/{id}/pay`
- **Auth Header:** `Bearer <student_access_token>`
- **Phản hồi (200 OK):** Trả về `RegistrationResponse` với `status: "APPROVED"`.

> [!IMPORTANT]
> Ngay sau khi gọi API `/pay` thành công:
>
> 1. Giường chuyển từ trạng thái **Giữ chỗ (`RESERVED`)** sang **Đã có người ở (`OCCUPIED`)**.
> 2. Hồ sơ lưu trú chính thức (`ResidencyRecord`) và Biên bản nhận phòng (`CheckIn`) được hệ thống tự động sinh ra.
> 3. FE nên chuyển hướng (Redirect) sinh viên thẳng tới trang **Làm thủ tục nhận phòng online**: `/student/check-in`.

---

### 2.4. Sinh viên chủ động hủy đơn

Khi đơn đang ở trạng thái `PENDING_PAYMENT`, sinh viên có thể bấm **"Hủy đơn đăng ký"**.

- **Endpoint:** `POST /registrations/{id}/cancel`
- **Auth Header:** `Bearer <student_access_token>`
- **Phản hồi (200 OK):** Trả về `RegistrationResponse` với `status: "CANCELLED"`. Giường lập tức được giải phóng.

---

## 3. Luồng Giao Diện (UI Flow) & Xử Lý Đồng Hồ Đếm Ngược 24h

### Bước 1: Form chọn giường & Tạo đơn

1. Hiển thị Form chọn Tòa ➔ Tầng ➔ Phòng ➔ Giường ➔ Chu kỳ (6 tháng / 1 năm).
2. Khi người dùng bấm **"Xác nhận đăng ký"**:
   - Gọi `POST /registrations`.
   - Lưu thông tin đơn trả về vào State/Store.
   - Chuyển màn hình sang **Trạng thái Chờ thanh toán**.

### Bước 2: Màn hình Chờ thanh toán (Pending Payment State)

Hiển thị thẻ thông tin giữ chỗ bao gồm:

- Thông tin phòng/giường đã chọn.
- Tổng số tiền cần thanh toán (`totalAmount`).
- **Đồng hồ đếm ngược 24 tiếng:**
  - Tính thời gian còn lại: `remainingMs = new Date(registration.paymentDeadline).getTime() - Date.now()`.
  - Cập nhật mỗi giây (`setInterval`).
  - Khi `remainingMs <= 0`: Hiển thị thông báo _"Đơn đăng ký đã hết hạn giữ chỗ"_ và cập nhật UI sang trạng thái `EXPIRED`.
- **2 Nút hành động:**
  - `[Thanh toán ngay]` ➔ Mở Modal chọn phương thức thanh toán / Gọi `POST /registrations/{id}/pay`.
  - `[Hủy đăng ký]` ➔ Mở dialog xác nhận ➔ Gọi `POST /registrations/{id}/cancel`.

### Bước 3: Sau khi Thanh toán thành công

1. Gọi `POST /registrations/{id}/pay` thành công.
2. Hiển thị thông báo Toast: _"Thanh toán thành công! Hồ sơ lưu trú đã được khởi tạo."_
3. Chuyển hướng người dùng sang đường dẫn: `/student/check-in` để tiếp tục quy trình nhận phòng.

---

## 4. Bảng Trạng Thái & Hành Động FE Tương Ứng

| Trạng thái (`status`) | Badge trên UI     | Nút bấm / Hành động hiển thị                              |
| :-------------------- | :---------------- | :-------------------------------------------------------- |
| `PENDING_PAYMENT`     | 🟡 Chờ thanh toán | Đếm ngược 24h + Nút **Thanh toán ngay** + Nút **Hủy đơn** |
| `APPROVED` / `PAID`   | 🟢 Đã hoàn tất    | Nút **Làm thủ tục nhận phòng (Check-in)**                 |
| `EXPIRED`             | 🔴 Đã hết hạn     | Thông báo hết 24h + Nút **Đăng ký lại**                   |
| `CANCELLED`           | ⚪ Đã hủy         | Nút **Tạo đăng ký mới**                                   |
| `REJECTED`            | 🔴 Đã từ chối     | Hiển thị lý do từ chối (`processedNote`)                  |
