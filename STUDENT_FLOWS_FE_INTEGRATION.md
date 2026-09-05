# Yêu cầu tích hợp API — Luồng tự phục vụ của Sinh viên

> **Trạng thái tài liệu:** Đây là tài liệu **yêu cầu (requirements)** cho các API **chưa được
> backend triển khai**. Toàn bộ luồng mô tả bên dưới hiện đang chạy bằng **mock data phía
> frontend** (`src/mocks/*`, không gọi API thật). Mục tiêu của tài liệu là mô tả đầy đủ nghiệp vụ,
> dữ liệu và trạng thái mà FE đang cài đặt, để BE thiết kế và hiện thực API tương ứng.
>
> Tên trường/endpoint đề xuất bên dưới có thể điều chỉnh theo quy ước của BE — quan trọng là giữ
> đúng **ý nghĩa nghiệp vụ** và **các trường dữ liệu** đã liệt kê. Sau khi BE chốt API, FE sẽ cập
> nhật lại theo response thật (tương tự cách đã làm với `FE_STUDENT_INTEGRATION.md` và
> `FACILITIES_FE_INTEGRATION.md`).

## 0. Phạm vi tài liệu

5 luồng nghiệp vụ của **sinh viên**, theo đúng thứ tự vòng đời lưu trú:

1. [Đăng ký KTX](#3-luồng-1-đăng-ký-ktx-dormitory-registration)
2. [Nhận phòng](#4-luồng-2-nhận-phòng-check-in)
3. [Yêu cầu chuyển phòng](#5-luồng-3-yêu-cầu-chuyển-phòng-room-transfer-request)
4. [Yêu cầu trả phòng](#6-luồng-4-yêu-cầu-trả-phòng-room-checkout-request)
5. [Yêu cầu hỗ trợ & bảo trì](#7-luồng-5-yêu-cầu-hỗ-trợ--bảo-trì-support--maintenance-request)

3 luồng yêu cầu (3, 4, 5) đều có **2 phía**: sinh viên tạo/theo dõi yêu cầu (trang "Yêu cầu của
tôi") và nhân viên KTX duyệt yêu cầu (3 trang quản trị riêng: Yêu cầu chuyển phòng / Yêu cầu trả
phòng / Yêu cầu hỗ trợ & bảo trì). Tài liệu mô tả **cả 2 phía** vì chúng dùng chung 1 resource và
BE cần API đáp ứng cả hai.

Các API **Buildings / Floors / Rooms / Beds / Assets** đã được BE hiện thực (xem
`FACILITIES_FE_INTEGRATION.md`) — luồng Đăng ký KTX và Nhận phòng sẽ **tái sử dụng** các API đó
thay vì yêu cầu thêm, phần tương ứng bên dưới sẽ ghi chú rõ.

---

## 1. Base URL & Authentication

Giống các module đã tích hợp:

```text
http://localhost:8080/api/sdms/v1
```

```http
Authorization: Bearer <access_token>
```

Toàn bộ API trong tài liệu này là API của **sinh viên đang đăng nhập** (`me`) — BE lấy
`studentId` từ JWT, **không** nhận `studentId` trong request body/query của các API tạo yêu cầu.
Các API duyệt yêu cầu (phía nhân viên) yêu cầu role `admin`/`staff`.

## 2. Quy ước chung

### 2.1 Định dạng lỗi

Theo đúng quy ước đã dùng ở `FACILITIES_FE_INTEGRATION.md`:

```json
{
  "timestamp": "2026-08-30T09:30:12Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Mô tả sự cố không được để trống",
  "path": "/api/sdms/v1/support-maintenance-requests"
}
```

- `400` — validate lỗi, hoặc vi phạm ràng buộc nghiệp vụ (ví dụ: gửi yêu cầu chuyển phòng khi đã
  có 1 yêu cầu `pending`).
- `401/403` — chưa đăng nhập / không đúng vai trò.
- `404` — không tìm thấy bản ghi, hoặc bản ghi không thuộc về sinh viên đang đăng nhập.
- `409` — xung đột trạng thái (ví dụ: duyệt một yêu cầu đã được xử lý trước đó bởi nhân viên khác).

### 2.2 Phân trang chung — `PageResponse<T>`

```ts
type PageResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}
```

### 2.3 Định dạng ngày giờ

Toàn bộ `submittedAt` / `createdAt` / `occurredAt`... là ISO-8601 UTC (`2026-08-20T09:30:00Z`). FE
tự format theo locale (`vi-VN` / `en-US`) khi hiển thị.

### 2.4 Mã yêu cầu (request code) hiển thị cho người dùng

FE hiện đang hiển thị mã ngắn dễ đọc thay vì UUID, theo tiền tố từng loại:

| Loại yêu cầu | Tiền tố mock hiện tại | Ghi chú |
|---|---|---|
| Đăng ký KTX | `REG-` | |
| Chuyển phòng | `YCCP` | sinh từ luồng "Yêu cầu của tôi" |
| Chuyển phòng (từ nhận phòng có sự cố) | `YCCP-CI-` | xem mục 4.6 |
| Trả phòng | `YCTP` | |
| Hỗ trợ & bảo trì | `YCBT` | |
| Hỗ trợ & bảo trì (tự sinh từ nhận phòng có sự cố) | `YCBT-CI-` | xem mục 4.5 |

Đề nghị BE giữ **1 mã định danh người dùng nhìn thấy được** (`id` dạng chuỗi như trên) song song
với khóa chính nội bộ (UUID), vì mã này xuất hiện xuyên suốt UI (bảng danh sách, chi tiết, thông
báo). Tiền tố/độ dài cụ thể do BE quyết định, miễn nhất quán và duy nhất.

### 2.5 Đính kèm & minh chứng hình ảnh — **khoảng trống cần BE bổ sung**

Ở tất cả các luồng có đính kèm (chuyển phòng, trả phòng, hỗ trợ & bảo trì, báo cáo sự cố khi nhận
phòng), FE hiện tại **chỉ lưu `File.name`** (chưa upload thật, chưa có preview). Đây là mock tạm —
BE cần cung cấp:

- 1 endpoint upload file (multipart/form-data) trả về `{ id, name, size, kind, url }`, dùng chung
  cho mọi loại yêu cầu.
- Các trường `attachments` / `evidenceNames` / `attachmentNames` trong các model bên dưới sẽ đổi
  thành mảng id/url trả về từ endpoint upload này thay vì chỉ tên file.

Xem thêm mục [8](#8-tổng-hợp-mở--cần-be-xác-nhận).

---

## 3. Luồng 1: Đăng ký KTX (Dormitory Registration)

### 3.1 Mô tả luồng

Trang `/student/register-dorm`. Sinh viên đi qua 5 bước chọn lựa (thanh tiến trình hiển thị theo
bước hiện tại, tính từ lựa chọn đã có, không phải trạng thái lưu ở BE):

1. Chọn **Tòa** → 2. Chọn **Tầng** → 3. Chọn **Phòng** (trong bảng phòng của tầng) → 4. Chọn
   **Giường** (trong sơ đồ giường của phòng) → 5. Chọn **kỳ đóng phí** (`6 tháng` / `1 năm`) và
   **Thanh toán ngay** hoặc **Thanh toán sau**.

- Danh sách Tòa/Tầng/Phòng/Giường: **tái sử dụng nguyên trạng API Buildings/Floors/Rooms đã có**
  (`GET /buildings`, `GET /floors?buildingId=`, `GET /rooms?buildingId=&floorId=`) — Room object
  đã có sẵn mảng `beds[]` với `status: available|occupied|maintenance` (xem
  `FACILITIES_FE_INTEGRATION.md` mục 7.1). FE chỉ cần lọc theo tòa/tầng đang chọn, **không cần API
  mới** cho bước 1–4.
- Chọn phòng/giường không khả dụng (`full`/`maintenance`/`occupied`) sẽ bị chặn ở FE và hiển thị
  cảnh báo — BE vẫn nên validate lại ở bước tạo đăng ký (phòng ngừa race-condition 2 sinh viên
  chọn cùng giường).
- **Thanh toán ngay**: mở modal QR chuyển khoản (hiện là UI giả lập, chưa nối cổng thanh toán
  thật) — sau khi xác nhận, đơn đăng ký chuyển sang đã thanh toán.
- **Thanh toán sau**: tạo đăng ký ở trạng thái chờ thanh toán, sinh viên thanh toán sau trong màn
  Công nợ (`/student/debts`, đã có tài liệu riêng nếu BE đã làm — không thuộc phạm vi file này).

### 3.2 Data model đề xuất

```ts
type RegistrationStatus =
  | 'draft'           // đang chọn, chưa submit — có thể không cần lưu ở BE
  | 'pending_payment'  // đã chọn xong, chưa thanh toán
  | 'paid'             // đã thanh toán, chờ BQL duyệt/ghi nhận
  | 'approved'         // đã duyệt — sinh hồ sơ lưu trú (xem 3.4)
  | 'rejected'
  | 'cancelled'
  | 'expired'          // quá hạn thanh toán

type DormRegistration = {
  id: string
  studentId: string        // lấy từ JWT khi tạo
  buildingId: string
  floorId: string
  roomId: string
  bedId: string
  pricingPeriod: '6months' | '1year'
  totalAmount: number       // = room.price * số tháng theo pricingPeriod
  status: RegistrationStatus
  paymentDeadline: string | null
  createdAt: string
  updatedAt: string
}
```

### 3.3 API đề xuất

| Method | Path | Mô tả |
|---|---|---|
| POST | `/registrations` | Tạo đăng ký mới cho sinh viên đang đăng nhập |
| GET | `/registrations/me` | Đăng ký hiện tại của sinh viên (nếu có, để tiếp tục luồng dở dang) |
| POST | `/registrations/{id}/pay` | Xác nhận thanh toán ngay → chuyển `paid` |
| GET | `/registrations/{id}` | Chi tiết 1 đăng ký |

Request body `POST /registrations`:

```json
{
  "buildingId": "b1e2c3d4-...",
  "floorId": "f1e2c3d4-...",
  "roomId": "r1e2c3d4-...",
  "bedId": "bed-07",
  "pricingPeriod": "6months"
}
```

### 3.4 Ràng buộc & liên kết dữ liệu — **cần BE xác nhận**

- Mỗi sinh viên chỉ nên có **tối đa 1 đăng ký đang hoạt động** (`pending_payment`/`paid`/`approved`)
  tại một thời điểm — BE trả `409` nếu tạo mới khi đã có đăng ký chưa kết thúc.
- Giường đã chọn (`bedId`) nên được **giữ chỗ tạm** (soft-lock) ngay khi tạo đăng ký ở trạng thái
  `pending_payment`, và **chính thức chuyển `occupied`** khi đăng ký chuyển `approved`, để tránh 2
  sinh viên cùng chọn 1 giường.
- **Khoảng trống hiện tại giữa 2 trang FE**: trang Đăng ký KTX (sinh viên) và trang **Hồ sơ lưu
  trú** (`/records`, phía nhân viên — xem `ResidencyRecord` trong `src/common/types/record.type.ts`)
  hiện là **2 luồng mock độc lập, chưa nối dữ liệu**. Đề xuất: khi đăng ký được `approved`, BE tự
  sinh 1 `ResidencyRecord` (`recordType: 'new'`) để đồng bộ với trang quản trị Hồ sơ lưu trú, và
  `registrationId` trên `ResidencyRecord` trỏ ngược lại đăng ký gốc. Cần BE xác nhận cách đặt tên/
  luồng này có khớp với thiết kế backend hiện có không.
- Thanh toán (QR chuyển khoản) hiện là **UI giả lập phía FE**, chưa gọi cổng thanh toán thật — nếu
  BE đã có/định làm module thanh toán riêng, luồng `POST /registrations/{id}/pay` nên gọi vào đó
  thay vì tự xử lý.

---

## 4. Luồng 2: Nhận phòng (Check-in)

### 4.1 Mô tả luồng

Trang `/student/check-in`. Áp dụng cho sinh viên đã có đăng ký `approved` / đã có lịch nhận phòng.
Gồm 3 bước hiển thị trên stepper: **Kiểm tra tài sản → Xác nhận thông tin → Hoàn thành**.

1. Sinh viên xem danh sách tài sản bàn giao trong phòng (nhóm theo danh mục: Nội thất / Thiết bị
   điện / Thiết bị vệ sinh / Khác), với từng tài sản đánh dấu **"Không có vấn đề"** hoặc
   **"Báo cáo"** sự cố (chọn loại sự cố + mô tả + tối đa 5 ảnh minh chứng).
2. Khi **toàn bộ** tài sản đã được đánh giá (không còn "Chưa kiểm tra") và sinh viên tick xác nhận
   chữ ký điện tử, nút "Xác nhận nhận phòng" mới bật.
3. Xác nhận xong → biên bản **bị khoá vĩnh viễn** (không sửa được nữa, dùng để đối chiếu lúc trả
   phòng) → mỗi tài sản có sự cố tự động sinh **1 yêu cầu Hỗ trợ & bảo trì** riêng (xem mục 4.5).
4. **Mới bổ sung**: nếu có ít nhất 1 tài sản được báo cáo sự cố, sinh viên được phép gửi ngay
   **1 yêu cầu Chuyển phòng** (dùng đúng form/luồng ở mục 5), không cần rời trang — xem mục 4.6.

### 4.2 Data model đề xuất

```ts
type HandoverAsset = {
  id: string
  name: string
  category: string          // 'Nội thất' | 'Thiết bị điện' | 'Thiết bị vệ sinh' | 'Khác'
  quantity: number
  status: 'unchecked' | 'ok' | 'issue'
  note?: string
  issueType?: 'damaged' | 'missing' | 'notWorking' | 'abnormal'
  evidenceNames?: string[]   // xem mục 2.5 — sẽ đổi thành id/url ảnh
}

type CheckInRecord = {
  id: string
  registrationId: string
  studentId: string
  roomId: string
  roomCode: string
  bedId: string
  bedCode: string
  building: string
  floor: string
  roomType: string
  expectedCheckInDate: string
  actualCheckInDate?: string   // set khi submit
  stayStartDate: string        // ngày bắt đầu tính phí — có thể khác ngày nhận phòng thực tế
  status: 'pending' | 'completed'
  assets: HandoverAsset[]
  initialElectricity: number   // chỉ số điện ban đầu, BQL ghi nhận
  initialWater: number
  depositPaid: number
  hasSignature: boolean
  lockedAt?: string            // != null nghĩa là biên bản đã khoá, không cho sửa
}
```

### 4.3 API đề xuất

| Method | Path | Mô tả |
|---|---|---|
| GET | `/check-in/me` | Lấy biên bản nhận phòng đang chờ xử lý của sinh viên (`null`/404 nếu không có) |
| PUT | `/check-in/{id}/assets/{assetId}` | Cập nhật đánh giá 1 tài sản (`ok` hoặc `issue` + mô tả + ảnh) trước khi khoá |
| POST | `/check-in/{id}/submit` | Xác nhận nhận phòng — khoá biên bản, trả về danh sách yêu cầu bảo trì vừa tự sinh |

Request body `PUT /check-in/{id}/assets/{assetId}`:

```json
{
  "status": "issue",
  "issueType": "damaged",
  "note": "Cửa tủ quần áo bị kẹt",
  "evidenceNames": ["IMG_001.jpg"]
}
```

Request body `POST /check-in/{id}/submit`:

```json
{ "hasSignature": true }
```

Response:

```json
{
  "completedAt": "2026-09-05T02:00:00Z",
  "maintenanceRequests": [
    {
      "id": "YCBT-CI-001",
      "assetId": "AST-04",
      "assetName": "Máy lạnh",
      "source": "check_in",
      "status": "pending",
      "description": "Máy lạnh không hoạt động"
    }
  ]
}
```

### 4.4 Danh sách tài sản bàn giao — tái sử dụng API Assets

Đề xuất: `assets` của 1 `CheckInRecord` chính là các bản ghi trong module **Facilities Assets**
đã có (`GET /assets?roomId=`, xem `FACILITIES_FE_INTEGRATION.md` mục 8), lọc theo `roomId` của
phòng sinh viên vừa nhận. FE nhóm theo `type`/danh mục để hiển thị. Cần BE xác nhận việc gắn nhãn
danh mục hiển thị (`Nội thất`/`Thiết bị điện`/...) là suy ra từ `Asset.type` hay cần thêm 1 trường
phân loại riêng.

### 4.5 Sự cố tài sản → tự sinh Yêu cầu Hỗ trợ & bảo trì

Mỗi tài sản có `status = issue` khi submit sẽ tự sinh **1 bản ghi `SupportMaintenanceRequest`**
(xem mục 7) với `source: 'check_in'`, `status: 'pending'`, gắn `assetId`/`assetName`, xuất hiện
ngay trong danh sách "Yêu cầu của tôi" của sinh viên và trong hàng đợi duyệt của nhân viên — **dùng
chung 100% API/DB với các yêu cầu hỗ trợ & bảo trì do sinh viên tự tạo** ở mục 7, chỉ khác giá trị
`source`.

### 4.6 Sự cố tài sản → cho phép gửi Yêu cầu chuyển phòng ngay (mới bổ sung)

Nghiệp vụ mới: nếu biên bản nhận phòng có **≥ 1** tài sản được báo cáo sự cố (không cần chờ khoá
biên bản), UI hiển thị thêm nút **"Yêu cầu chuyển phòng"**. Bấm vào mở đúng form/modal chuyển
phòng dùng chung với mục 5 (vị trí hiện tại lấy tự động từ `CheckInRecord`, không cho sửa; vị trí
mong muốn + lý do do sinh viên nhập). Sau khi gửi:

- Yêu cầu tạo ra là **1 `RoomTransferRequest` bình thường** (mục 5), không phải resource riêng —
  chỉ khác ở việc mã hiển thị có thể mang tiền tố khác (`YCCP-CI-...`, xem mục 2.4) để phân biệt
  nguồn gốc nếu BE muốn thống kê.
- Mỗi biên bản nhận phòng chỉ tạo **tối đa 1** yêu cầu chuyển phòng theo cách này — sau khi đã có 1
  yêu cầu (trạng thái bất kỳ), nút trên đổi thành hiển thị trạng thái yêu cầu đó thay vì cho tạo
  thêm. Đề xuất BE thêm trường liên kết ngược, ví dụ `RoomTransferRequest.originCheckInId`, để ràng
  buộc "1 biên bản → tối đa 1 yêu cầu chuyển phòng phát sinh từ nhận phòng".

Đề xuất API bổ sung riêng cho thao tác này (hoặc dùng thẳng `POST /room-transfer-requests` ở mục
5.3 kèm `originCheckInId` — BE chọn phương án phù hợp kiến trúc):

| Method | Path | Mô tả |
|---|---|---|
| POST | `/check-in/{id}/room-transfer-request` | Tạo yêu cầu chuyển phòng từ biên bản nhận phòng đang có sự cố |

```json
// Request
{
  "desiredBuilding": "Tòa B",
  "desiredRoom": "B205",
  "desiredBed": "Giường 02",
  "reason": "Phòng có nhiều thiết bị hư hỏng, ảnh hưởng sinh hoạt."
}
```

```json
// Response — trả về RoomTransferRequest vừa tạo (xem cấu trúc ở mục 5.2)
{
  "id": "YCCP-CI-001",
  "status": "pending",
  "submittedAt": "2026-09-05T02:10:00Z",
  "desiredLocation": { "building": "Tòa B", "room": "B205", "bed": "Giường 02", "floor": "T2" },
  "reason": "Phòng có nhiều thiết bị hư hỏng, ảnh hưởng sinh hoạt."
}
```

---

## 5. Luồng 3: Yêu cầu chuyển phòng (Room Transfer Request)

### 5.1 Mô tả luồng

**Phía sinh viên** (`/student/requests`, tab "Chuyển phòng"): tạo yêu cầu qua form 1 bước gồm vị
trí hiện tại (chỉ đọc, hệ thống tự điền từ hồ sơ lưu trú hiện tại của sinh viên), vị trí mong muốn
(chọn tòa/phòng/giường mong muốn) và lý do (bắt buộc, tối đa 500 ký tự). Theo dõi trạng thái
`pending` / `approved` / `rejected` trong bảng "Yêu cầu của tôi" (dùng chung với 2 loại yêu cầu
khác, xem mục 8).

**Phía nhân viên** (`/requests/room-transfers`): danh sách + bộ lọc (từ khoá, trạng thái, tòa hiện
tại, tòa mong muốn, khoảng ngày gửi), xem chi tiết 1 yêu cầu (thông tin sinh viên, vị trí hiện
tại/mong muốn, lý do, tài liệu đính kèm, lịch sử xử lý), nhập ghi chú xử lý, **Phê duyệt** hoặc
**Từ chối** (chỉ khi yêu cầu đang `pending`).

### 5.2 Data model đề xuất

```ts
type RoomTransferRequestStatus = 'pending' | 'approved' | 'rejected'

type RoomTransferLocation = { building: string; floor: string; room: string; bed: string }

type RoomTransferRequest = {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  submittedAt: string
  status: RoomTransferRequestStatus
  currentLocation: RoomTransferLocation   // BE tự điền từ hồ sơ lưu trú hiện tại, sinh viên không nhập
  desiredLocation: RoomTransferLocation
  reason: string
  attachments: { id: string; name: string; size: string; kind: 'document' | 'image' }[]
  processedNote?: string        // nhân viên nhập khi duyệt/từ chối
  processedBy?: string
  processedAt?: string
  originCheckInId?: string      // có giá trị nếu tạo từ luồng nhận phòng (mục 4.6)
}
```

`history` (dòng thời gian hiển thị ở FE — "Sinh viên gửi yêu cầu" / "Đang chờ phê duyệt" /
"Yêu cầu đã được phê duyệt" / "Yêu cầu đã bị từ chối") nên được BE trả về dạng dữ liệu thô, không
phải chuỗi dịch sẵn:

```ts
type RequestTimelineItem = {
  status: 'submitted' | 'awaiting_approval' | 'approved' | 'rejected'
  occurredAt: string
  actor?: string   // tên nhân viên xử lý, nếu có
}
```

(FE tự map `status` sang nhãn đa ngôn ngữ — áp dụng chung cho cả 3 loại yêu cầu ở mục 5/6/7, không
lặp lại ở các mục sau.)

### 5.3 API đề xuất

**Phía sinh viên:**

| Method | Path | Mô tả |
|---|---|---|
| POST | `/room-transfer-requests` | Tạo yêu cầu mới |
| GET | `/room-transfer-requests/me?page=&size=` | Danh sách yêu cầu của sinh viên đang đăng nhập |
| GET | `/room-transfer-requests/{id}` | Chi tiết 1 yêu cầu (chỉ nếu thuộc sinh viên đó, hoặc là nhân viên) |

Request body `POST /room-transfer-requests`:

```json
{
  "desiredBuilding": "Tòa B",
  "desiredRoom": "B205",
  "desiredBed": "Giường 02",
  "reason": "Phòng hiện tại bị ồn vào ban đêm.",
  "attachmentIds": ["att-001", "att-002"]
}
```

**Phía nhân viên:**

| Method | Path | Mô tả |
|---|---|---|
| GET | `/room-transfer-requests?page=&size=&keyword=&status=&currentBuilding=&desiredBuilding=&fromDate=&toDate=` | Danh sách + bộ lọc |
| PUT | `/room-transfer-requests/{id}/approve` | Duyệt yêu cầu (body: `{ "note": "..." }`) |
| PUT | `/room-transfer-requests/{id}/reject` | Từ chối yêu cầu (body: `{ "note": "..." }`) |

### 5.4 Ràng buộc nghiệp vụ & tác động dữ liệu — **cần BE xác nhận**

- Sinh viên chỉ nên có **tối đa 1 yêu cầu chuyển phòng đang `pending`** tại một thời điểm — BE trả
  `409`/`400` khi tạo mới nếu đã có yêu cầu `pending`.
- Duyệt (`approve`) chỉ áp dụng được khi yêu cầu đang `pending` (BE trả `409` nếu yêu cầu đã được
  xử lý bởi request khác trước đó — tránh 2 nhân viên duyệt trùng).
- Khi **duyệt**: BE cần cập nhật giường cũ → `available`, giường mới → `occupied`, và tạo bản ghi
  lịch sử chuyển phòng (tương ứng `ResidencyRecord` với `recordType: 'room_transfer'`,
  `oldLocation`/`newLocation` — xem `src/common/types/record.type.ts`) để đồng bộ với trang quản
  trị **Hồ sơ lưu trú**. Đây là điểm nối dữ liệu **hiện chưa có ở FE mock**, cần BE xác nhận thiết
  kế.
- Khi **từ chối**: không có tác động dữ liệu phòng/giường nào khác ngoài đổi `status`.

---

## 6. Luồng 4: Yêu cầu trả phòng (Room Checkout Request)

### 6.1 Mô tả luồng

Tương tự cấu trúc mục 5. **Phía sinh viên** (`/student/requests`, tab "Trả phòng"): form gồm vị trí
hiện tại (chỉ đọc), **ngày dự kiến trả phòng** (bắt buộc, kiểu ngày) và lý do trả phòng (bắt buộc).
**Phía nhân viên** (`/requests/room-checkouts`): danh sách + bộ lọc, xem chi tiết, **Phê duyệt**/
**Từ chối** (chỉ khi `pending`).

### 6.2 Data model đề xuất

```ts
type RoomCheckoutRequestStatus = 'pending' | 'approved' | 'rejected'

type RoomCheckoutRequest = {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  building: string
  floor: string
  room: string
  bed: string
  submittedAt: string
  expectedCheckoutDate: string
  status: RoomCheckoutRequestStatus
  reason: string
  studentNote: string
  attachments: { id: string; name: string; size: string; kind: 'document' | 'image' }[]
  processedNote?: string
  processedBy?: string
  processedAt?: string
}
```

### 6.3 API đề xuất

**Phía sinh viên:**

| Method | Path | Mô tả |
|---|---|---|
| POST | `/room-checkout-requests` | Tạo yêu cầu trả phòng |
| GET | `/room-checkout-requests/me?page=&size=` | Danh sách yêu cầu của sinh viên đang đăng nhập |
| GET | `/room-checkout-requests/{id}` | Chi tiết 1 yêu cầu |

Request body:

```json
{
  "expectedCheckoutDate": "2026-12-15",
  "reason": "Kết thúc khóa học.",
  "studentNote": "",
  "attachmentIds": []
}
```

**Phía nhân viên:**

| Method | Path | Mô tả |
|---|---|---|
| GET | `/room-checkout-requests?page=&size=&keyword=&status=&building=&room=&fromDate=&toDate=` | Danh sách + bộ lọc |
| PUT | `/room-checkout-requests/{id}/approve` | Duyệt (body: `{ "note": "..." }`) |
| PUT | `/room-checkout-requests/{id}/reject` | Từ chối (body: `{ "note": "..." }`) |

### 6.4 Ràng buộc nghiệp vụ — **cần BE xác nhận**

- Sinh viên chỉ nên có **tối đa 1 yêu cầu trả phòng đang `pending`**.
- Khi **duyệt**: giường của sinh viên → `available`; hợp đồng/hồ sơ lưu trú tương ứng chuyển
  `status: ended` (`ResidencyRecord`, có `actualCheckoutDate`/`endedDate`/`endedReason`) — cần
  đối chiếu với luồng "trả phòng" đã có sẵn ở trang Hồ sơ lưu trú (`RecordsPage` đã có modal
  `CheckoutModal` cho nhân viên tự trả phòng thủ công) để tránh 2 nguồn ghi đè nhau; BE xác nhận
  yêu cầu trả phòng do sinh viên gửi có tự động hoàn tất luôn hồ sơ, hay chỉ là bước "xin phép",
  còn thao tác trả phòng thực tế (đối chiếu tài sản, chỉ số điện nước) vẫn do nhân viên làm riêng
  ở `RecordsPage` sau khi duyệt.
- Không có nghiệp vụ liên quan đến kiểm tra công nợ trong phạm vi tài liệu này — nếu BE cần chặn
  duyệt khi sinh viên còn nợ phí, cần bổ sung kiểm tra riêng (liên quan module Công nợ).

---

## 7. Luồng 5: Yêu cầu hỗ trợ & bảo trì (Support & Maintenance Request)

### 7.1 Mô tả luồng

**Phía sinh viên** (`/student/requests`, tab "Hỗ trợ & bảo trì"): form gồm loại sự cố (điện/nước/
internet/thiết bị khác), vị trí (phòng/khu vực chung), vị trí hiện tại (chỉ đọc), mức độ ưu tiên
(thấp/trung bình/cao — bắt buộc chọn), mô tả chi tiết (bắt buộc) và ảnh đính kèm (tùy chọn).
**Phía nhân viên** (`/requests/support-maintenance`): danh sách + bộ lọc (từ khoá, trạng thái, mức
độ ưu tiên, loại sự cố, tòa), xem chi tiết, **Phê duyệt**/**Từ chối** (chỉ khi `pending`).

Loại yêu cầu này còn được **tự động sinh** từ luồng Nhận phòng khi có tài sản báo sự cố (mục 4.5)
— dùng chung 100% resource, phân biệt bằng trường `source`.

### 7.2 Data model đề xuất

```ts
type SupportMaintenanceStatus = 'pending' | 'approved' | 'rejected'
type SupportMaintenancePriority = 'low' | 'medium' | 'high'
type SupportMaintenanceIssueType =
  | 'electrical' | 'plumbing' | 'internet' | 'doorLock' | 'appliance' | 'other'
type SupportMaintenanceSource = 'student_submitted' | 'check_in'

type SupportMaintenanceRequest = {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  faculty: string
  className: string
  phone: string
  email: string
  title: string
  description: string
  issueType: SupportMaintenanceIssueType
  issueLocation: 'room' | 'commonArea'
  priority: SupportMaintenancePriority
  status: SupportMaintenanceStatus
  building: string
  room: string
  submittedAt: string
  attachments: { id: string; name: string; size: string; kind: 'document' | 'image' }[]
  processedNote?: string
  processedBy?: string
  processedAt?: string
  source: SupportMaintenanceSource
  originCheckInAssetId?: string   // có giá trị nếu source = 'check_in'
}
```

> Ghi chú: mock FE hiện dùng `titleKey`/`descriptionKey` (khóa i18n) vì dữ liệu mẫu cần đa ngôn
> ngữ. Với dữ liệu thật do sinh viên nhập, BE trả **chuỗi văn bản thật** (`title`, `description`),
> không phải khóa dịch.

### 7.3 API đề xuất

**Phía sinh viên:**

| Method | Path | Mô tả |
|---|---|---|
| POST | `/support-maintenance-requests` | Tạo yêu cầu hỗ trợ/bảo trì |
| GET | `/support-maintenance-requests/me?page=&size=` | Danh sách yêu cầu của sinh viên đang đăng nhập (gồm cả yêu cầu tự sinh từ nhận phòng) |
| GET | `/support-maintenance-requests/{id}` | Chi tiết 1 yêu cầu |

Request body:

```json
{
  "issueType": "electrical",
  "issueLocation": "room",
  "priority": "medium",
  "title": "Đèn phòng không hoạt động",
  "description": "Đèn học không sáng dù đã thay bóng.",
  "attachmentIds": []
}
```

**Phía nhân viên:**

| Method | Path | Mô tả |
|---|---|---|
| GET | `/support-maintenance-requests?page=&size=&keyword=&status=&priority=&issueType=&building=` | Danh sách + bộ lọc |
| PUT | `/support-maintenance-requests/{id}/approve` | Duyệt (body: `{ "note": "..." }`) |
| PUT | `/support-maintenance-requests/{id}/reject` | Từ chối (body: `{ "note": "..." }`) |

### 7.4 Ràng buộc & gợi ý liên kết — **cần BE xác nhận**

- Không giới hạn số lượng yêu cầu `pending` cùng lúc (khác với 2 loại yêu cầu trên) — sinh viên có
  thể báo nhiều sự cố khác nhau.
- Khi **duyệt** một yêu cầu có `originCheckInAssetId`, đề xuất BE liên kết sang **module Facilities
  Assets** đã có sẵn: gọi tương đương `POST /assets/{assetId}/maintenance-history` để tự chuyển
  `condition` tài sản sang `maintenance` và ghi log bảo trì, tránh nhân viên phải nhập lại thủ công
  ở 2 nơi. Cần BE xác nhận có muốn nối 2 luồng này hay giữ tách biệt (yêu cầu chỉ là "đơn xin", còn
  việc bảo trì tài sản nhân viên tạo thủ công sau khi duyệt).
- `priority` chỉ mang tính hiển thị/sắp xếp ở giai đoạn hiện tại, không có SLA/deadline tự động đi
  kèm — nếu nghiệp vụ cần, cần bổ sung riêng.

---

## 8. Trang tổng hợp "Yêu cầu của tôi" (`/student/requests`)

FE hiển thị **1 bảng duy nhất** gộp cả 3 loại yêu cầu ở mục 5/6/7 (cột "Loại yêu cầu" phân biệt),
kèm bộ đếm tổng/chờ duyệt/đã duyệt/từ chối và tìm kiếm/lọc theo loại + khoảng ngày gửi.

Đề xuất 1 trong 2 phương án — **cần BE chọn và xác nhận**:

- **Phương án A (khuyến nghị)**: BE cung cấp thêm 1 endpoint tổng hợp
  `GET /me/requests?kind=&page=&size=&fromDate=&toDate=&keyword=` trả về danh sách rút gọn:

  ```ts
  type StudentRequestSummary = {
    id: string
    kind: 'roomTransfer' | 'roomCheckout' | 'supportMaintenance'
    summary: string        // 1 dòng tóm tắt — vd lý do chuyển phòng, hoặc tiêu đề sự cố
    submittedAt: string
    status: 'pending' | 'approved' | 'rejected'
  }
  ```

  Khi sinh viên bấm "Xem", FE gọi tiếp `GET /{kind-endpoint}/{id}` tương ứng (mục 5.3/6.3/7.3) để
  lấy đầy đủ chi tiết.

- **Phương án B**: FE tự gọi 3 endpoint `GET .../me` ở mục 5/6/7 song song rồi gộp + sắp xếp lại
  theo `submittedAt` ở phía client. Đơn giản hơn cho BE (không cần endpoint mới) nhưng tốn 3 lượt
  gọi mỗi lần tải trang và phân trang tổng không chính xác tuyệt đối (phải phân trang từng nguồn
  rồi merge).

---

## 9. Bảng tổng hợp toàn bộ endpoint đề xuất

| # | Method | Path | Vai trò | Mô tả |
|---|---|---|---|---|
| 1 | POST | `/registrations` | Sinh viên | Tạo đăng ký KTX |
| 2 | GET | `/registrations/me` | Sinh viên | Đăng ký hiện tại |
| 3 | POST | `/registrations/{id}/pay` | Sinh viên | Xác nhận thanh toán ngay |
| 4 | GET | `/registrations/{id}` | Cả 2 | Chi tiết đăng ký |
| 5 | GET | `/check-in/me` | Sinh viên | Biên bản nhận phòng đang chờ xử lý |
| 6 | PUT | `/check-in/{id}/assets/{assetId}` | Sinh viên | Đánh giá 1 tài sản bàn giao |
| 7 | POST | `/check-in/{id}/submit` | Sinh viên | Xác nhận nhận phòng, khoá biên bản |
| 8 | POST | `/check-in/{id}/room-transfer-request` | Sinh viên | Gửi yêu cầu chuyển phòng từ nhận phòng có sự cố |
| 9 | POST | `/room-transfer-requests` | Sinh viên | Tạo yêu cầu chuyển phòng |
| 10 | GET | `/room-transfer-requests/me` | Sinh viên | Danh sách yêu cầu chuyển phòng của tôi |
| 11 | GET | `/room-transfer-requests/{id}` | Cả 2 | Chi tiết yêu cầu chuyển phòng |
| 12 | GET | `/room-transfer-requests` | Nhân viên | Danh sách + lọc toàn hệ thống |
| 13 | PUT | `/room-transfer-requests/{id}/approve` | Nhân viên | Duyệt |
| 14 | PUT | `/room-transfer-requests/{id}/reject` | Nhân viên | Từ chối |
| 15 | POST | `/room-checkout-requests` | Sinh viên | Tạo yêu cầu trả phòng |
| 16 | GET | `/room-checkout-requests/me` | Sinh viên | Danh sách yêu cầu trả phòng của tôi |
| 17 | GET | `/room-checkout-requests/{id}` | Cả 2 | Chi tiết yêu cầu trả phòng |
| 18 | GET | `/room-checkout-requests` | Nhân viên | Danh sách + lọc toàn hệ thống |
| 19 | PUT | `/room-checkout-requests/{id}/approve` | Nhân viên | Duyệt |
| 20 | PUT | `/room-checkout-requests/{id}/reject` | Nhân viên | Từ chối |
| 21 | POST | `/support-maintenance-requests` | Sinh viên | Tạo yêu cầu hỗ trợ & bảo trì |
| 22 | GET | `/support-maintenance-requests/me` | Sinh viên | Danh sách yêu cầu của tôi |
| 23 | GET | `/support-maintenance-requests/{id}` | Cả 2 | Chi tiết yêu cầu |
| 24 | GET | `/support-maintenance-requests` | Nhân viên | Danh sách + lọc toàn hệ thống |
| 25 | PUT | `/support-maintenance-requests/{id}/approve` | Nhân viên | Duyệt |
| 26 | PUT | `/support-maintenance-requests/{id}/reject` | Nhân viên | Từ chối |
| 27 | GET | `/me/requests` | Sinh viên | (Tuỳ chọn — phương án A mục 8) Danh sách tổng hợp 3 loại yêu cầu |
| 28 | POST | `/attachments` (tên đề xuất) | Cả 2 | Upload file đính kèm dùng chung (xem mục 2.5) |

---

## 10. Tổng hợp mở — cần BE xác nhận

1. **Đăng ký ↔ Hồ sơ lưu trú**: khi đăng ký được duyệt/thanh toán, có tự sinh `ResidencyRecord`
   phía quản trị (`/records`) không? (mục 3.4)
2. **Thanh toán đăng ký**: dùng module Công nợ/thanh toán đã có sẵn, hay cần API thanh toán riêng
   cho đăng ký? (mục 3.4)
3. **Danh sách tài sản bàn giao lúc nhận phòng**: lấy trực tiếp từ `GET /assets?roomId=` (module
   Facilities) hay là 1 checklist riêng do BE định nghĩa theo từng loại phòng? (mục 4.4)
4. **Chuyển phòng được duyệt** → cập nhật giường cũ/mới + tạo lịch sử chuyển phòng ở `/records`
   như thế nào? (mục 5.4)
5. **Trả phòng do sinh viên yêu cầu** vs **trả phòng nhân viên tự thao tác** ở `/records` — duyệt
   yêu cầu có tự hoàn tất luôn hồ sơ lưu trú, hay chỉ là bước "xin phép" trước? (mục 6.4)
6. **Yêu cầu hỗ trợ & bảo trì được duyệt** có tự tạo bản ghi lịch sử bảo trì ở module Assets
   không, hay nhân viên tự nhập tay sau đó? (mục 7.4)
7. **Trang "Yêu cầu của tôi"**: chọn phương án A (endpoint tổng hợp) hay B (FE tự gộp 3 nguồn)?
   (mục 8)
8. **Upload đính kèm**: endpoint chung cho mọi loại yêu cầu, hay mỗi loại yêu cầu có endpoint
   upload riêng gắn theo `requestId`? (mục 2.5)
9. **Giới hạn 1 yêu cầu `pending`/loại** (chuyển phòng, trả phòng) — xác nhận ràng buộc và mã lỗi
   trả về khi vi phạm.
