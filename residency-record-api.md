# Tài liệu API: Hồ Sơ Lưu Trú (Residency Record)

Tài liệu này mô tả chi tiết các API liên quan đến việc lấy dữ liệu hồ sơ lưu trú của sinh viên trong Ký túc xá, dành cho Frontend (FE) tích hợp.

---

## 1. Dữ liệu trả về (Data Models)

### `ResidencyRecordResponse`

Mô hình dữ liệu chi tiết của một hồ sơ lưu trú.

```typescript
interface ResidencyRecordResponse {
  id: string // ID của hồ sơ lưu trú
  studentId: string // Mã/ID của sinh viên
  recordType: string // Loại hồ sơ (Ví dụ: "NEW", "TRANSFER", ...)
  buildingId: string | null // ID tòa nhà
  buildingName: string | null // Tên tòa nhà
  floorId: string | null // ID tầng
  floorName: string | null // Tên tầng
  roomId: string | null // ID phòng
  roomCode: string | null // Mã phòng
  bedId: string | null // ID giường
  bedCode: string | null // Mã giường
  oldBuildingName: string | null // Tên tòa nhà cũ (nếu là chuyển phòng)
  oldRoomCode: string | null // Mã phòng cũ (nếu là chuyển phòng)
  oldBedCode: string | null // Mã giường cũ (nếu là chuyển phòng)
  registrationId: string | null // ID của đơn đăng ký tương ứng
  roomTransferRequestId: string | null // ID của đơn chuyển phòng tương ứng
  roomCheckoutRequestId: string | null // ID của đơn trả phòng tương ứng
  effectiveDate: string | null // Ngày bắt đầu có hiệu lực (ISO 8601 string)
  endedReason: string | null // Lý do kết thúc hồ sơ (nếu đã kết thúc)
}
```

### `PageResponse<T>`

Cấu trúc phân trang chung được sử dụng bởi hệ thống.

```typescript
interface PageResponse<T> {
  content: T[] // Danh sách dữ liệu của trang hiện tại
  page: number // Số trang hiện tại (bắt đầu từ 0)
  size: number // Số lượng phần tử tối đa trên 1 trang
  totalElements: number // Tổng số phần tử trên toàn bộ hệ thống
  totalPages: number // Tổng số trang
  first: boolean // Có phải là trang đầu tiên hay không?
  last: boolean // Có phải là trang cuối cùng hay không?
}
```

---

## 2. API Danh Sách Các Hồ Sơ Lưu Trú (Dành cho Nhân viên)

API này dùng để tải lên danh sách tất cả các hồ sơ lưu trú, hỗ trợ phân trang và tìm kiếm/lọc.

- **Endpoint:** `GET /residency-records`
- **Quyền yêu cầu:** `Staff` (Cần gửi kèm Token có quyền nhân viên)
- **Headers:**
  - `Authorization: Bearer <token>`

### Tham số Query (Query Parameters)

| Tên tham số  | Kiểu dữ liệu | Bắt buộc | Mặc định | Mô tả                                               |
| :----------- | :----------- | :------: | :------- | :-------------------------------------------------- |
| `page`       | `number`     |  Không   | `0`      | Trang cần lấy (0-indexed).                          |
| `size`       | `number`     |  Không   | `10`     | Số lượng hồ sơ mỗi trang.                           |
| `studentId`  | `string`     |  Không   | `null`   | Lọc danh sách theo mã/ID sinh viên.                 |
| `recordType` | `string`     |  Không   | `null`   | Lọc theo loại hồ sơ (ví dụ: `NEW`, `TRANSFER`,...). |

### Kết quả trả về thành công (200 OK)

Trả về danh sách hồ sơ được bọc trong cấu trúc `PageResponse`.

```json
{
  "content": [
    {
      "id": "res-12345",
      "studentId": "sv-001",
      "recordType": "NEW",
      "buildingId": "b-1",
      "buildingName": "Tòa A",
      "floorId": "f-1",
      "floorName": "Tầng 1",
      "roomId": "r-101",
      "roomCode": "101",
      "bedId": "bed-1",
      "bedCode": "Giường 1",
      "oldBuildingName": null,
      "oldRoomCode": null,
      "oldBedCode": null,
      "registrationId": "reg-999",
      "roomTransferRequestId": null,
      "roomCheckoutRequestId": null,
      "effectiveDate": "2026-09-10T10:00:00Z",
      "endedReason": null
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 50,
  "totalPages": 5,
  "first": true,
  "last": false
}
```

---

## 3. API Lấy Hồ Sơ Lưu Trú Của Bản Thân (Dành cho Sinh viên)

API này dùng để lấy thông tin hồ sơ lưu trú **đang hoạt động (hiện tại)** của sinh viên đang đăng nhập.

- **Endpoint:** `GET /residency-records/me`
- **Quyền yêu cầu:** `Student` (Cần gửi kèm Token của sinh viên)
- **Headers:**
  - `Authorization: Bearer <token>`

### Tham số Query

- _(Không có)_

### Kết quả trả về thành công (200 OK)

Trả về trực tiếp đối tượng `ResidencyRecordResponse`.

```json
{
  "id": "res-12345",
  "studentId": "sv-001",
  "recordType": "NEW",
  "buildingId": "b-1",
  "buildingName": "Tòa A",
  "floorId": "f-1",
  "floorName": "Tầng 1",
  "roomId": "r-101",
  "roomCode": "101",
  "bedId": "bed-1",
  "bedCode": "Giường 1",
  "oldBuildingName": null,
  "oldRoomCode": null,
  "oldBedCode": null,
  "registrationId": "reg-999",
  "roomTransferRequestId": null,
  "roomCheckoutRequestId": null,
  "effectiveDate": "2026-09-10T10:00:00Z",
  "endedReason": null
}
```

> [!TIP]
> Frontend có thể dùng `/residency-records/me` để hiển thị trang tổng quan thông tin phòng/giường hiện tại ngay khi sinh viên đăng nhập.
