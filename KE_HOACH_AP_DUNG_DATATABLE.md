# Kế hoạch: dùng `DataTable` cho mọi màn hình có bảng, bật thao tác cột và giãn đầy chiều ngang

> Ngày lập: 04/10/2026. Phạm vi: repo FE `smart-dormitory-management-system`. Tài liệu này chỉ là kế hoạch, chưa sửa code.
> Liên quan: `PROJECT_RULES.md` mục 11 (quy chuẩn bảng) và mục 13 (component bảng dùng chung).

## 1. Mục tiêu

1. Mọi bảng dữ liệu trong hệ thống dùng **một component chung** là `src/common/components/DataTable`, không còn `<table>` tự viết trong page.
2. Mọi bảng có **thao tác trên cột** giống nhau: sắp xếp, ghim trái/phải, kéo đổi độ rộng, đặt lại độ rộng/bố cục, ẩn/hiện cột. Bố cục được nhớ theo từng người dùng.
3. Bảng **luôn giãn đầy chiều ngang** vùng chứa. Không còn khoảng trống bên phải như màn hình *Giám sát sự cố IoT*. Khi tổng độ rộng cột lớn hơn vùng chứa thì cuộn ngang nội bộ.
4. Mobile vẫn hiển thị dạng card như hiện tại.

## 2. Hiện trạng

### 2.1. Ba nhóm bảng

| Nhóm | Số file | Thao tác cột | Ghi chú |
|---|---:|---|---|
| A. Đã dùng `DataTable` | 23 file (24 bảng) | Chỉ **7** bảng bật: Sinh viên, Tòa, Tầng, Phòng, Tài sản, Biểu giá (2 bảng) | 17 bảng còn lại không có menu cột |
| B. Dùng `ResponsiveTable` (phân hệ sinh viên) | 6 | Không có | Component riêng, tự render `<table>` + card mobile qua `renderCard` |
| C. `<table>` tự viết trong page/component | 11 file (17 bảng) | Không có | Tự làm phân trang, cuộn, sticky header; vi phạm mục 13 của `PROJECT_RULES.md` |

**Nhóm A** – `DataTable` chưa bật thao tác cột:
`access-control/AccessControlUsersTable`, `access-control/AuditLogTable`, `audit-logs/AuditLogsTable`, `floors/FloorRoomDraftTable`, `iot-devices/IotDeviceTable`, `iot-incidents/IotIncidentTable`, `notifications/NotificationManagementTable`, `records/RecordsTable`, `room-transfer-requests/RoomTransferRequestsTable`, `support-maintenance-requests/SupportMaintenanceTable`, `utility-management/UtilityRoomTable`, cùng các bảng trong `AssetsPage`, `BuildingsPage`, `FloorsPage`, `RoomsPage`, `StudentList` (kiểm tra lại từng bảng).

**Nhóm B** – `ResponsiveTable`:
`bills/StudentBillsPage`, `check-in/AssetChecklist`, `dormitory-registration/RoomTable`, `records/StudentResidencyRecordPage`, `student-requests/StudentRequestsPage`, `student-utilities/ConsumptionHistoryCard`.

**Nhóm C** – `<table>` tự viết:

| File | Số bảng | Đặc điểm |
|---|---:|---|
| `payments/pages/PaymentManagementPage.tsx` | 4 | Có phân trang |
| `registration-campaigns/pages/RegistrationCampaignsPage.tsx` | 3 | Danh sách đợt + bảng phân bổ |
| `regulations/pages/RegulationsPage.tsx` | 1 | Có phân trang |
| `room-checkout-requests/pages/RoomCheckoutRequestsPage.tsx` | 1 | Có phân trang; nên tách bảng ra `components/` |
| `reports/pages/DebtReportPage.tsx` | 1 | Báo cáo, có phân trang |
| `reports/pages/OccupancyReportPage.tsx` | 1 | Báo cáo, có phân trang |
| `reports/pages/RoomReportPage.tsx` | 1 | Báo cáo, có phân trang |
| `reports/pages/UtilityReportPage.tsx` | 1 | Báo cáo nhiều cột, có phân trang |
| `reports/pages/RevenueReportPage.tsx` | 2 | Top phòng, theo hạng mục; không phân trang |
| `utility-management/components/RoomTelemetryDetailModal.tsx` | 1 | Bảng 24 giờ trong modal; không phân trang |
| `dormitory-registration/components/CampaignInfo.tsx` | 1 | **Bảng thông tin dạng nhãn–giá trị**, không phải danh sách. Giữ nguyên, không chuyển |

### 2.2. Vì sao bảng bị co lại (như màn hình Giám sát sự cố IoT)

Ở chế độ không bật thao tác cột, `DataTable.tsx` render:

```tsx
<table className="... w-max min-w-full" style={{ minWidth }}>
```

Khi page truyền `minWidth={980}`, inline style `min-width: 980px` **ghi đè** class `min-w-full` (`min-width: 100%`). Bảng chỉ còn rộng bằng nội dung (`w-max`), nên thiếu chỗ ở bên phải.

Bảng bật thao tác cột không bị lỗi này vì `DataTable` đo vùng chứa (`ResizeObserver`) và chia phần dư cho các cột (`expandedTableWidth`). Mọi bảng nhóm A đang truyền `minWidth` mà chưa bật thao tác cột đều có thể bị co như vậy.

## 3. Thay đổi trong component dùng chung (làm trước)

### 3.1. Sửa lỗi co bảng (ưu tiên 1, ảnh hưởng toàn hệ thống)
- Đổi inline style thành `minWidth: minWidth ? \`max(100%, ${minWidth}px)\` : undefined`, để luôn tối thiểu bằng vùng chứa và vẫn giữ mức tối thiểu tính bằng px của page.
- Chỉ sửa 1 dòng nhưng có tác dụng ngay cho mọi bảng nhóm A, kể cả trước khi bật thao tác cột.

### 3.2. Bật thao tác cột mặc định (opt-out thay vì opt-in)
- Thêm prop `columnTools?: boolean` (mặc định `true`). Khi bật, tương đương `pinning`, `resizing`, `sorting` cùng bật và luôn có menu cột.
- Bảng nhỏ hoặc trong modal có thể tắt bằng `columnTools={false}`; từng cột vẫn tắt riêng được bằng `sortable: false`, `resizable: false`, `pinnable: false`.
- Quy ước cột đặc biệt, áp dụng tự động trong `DataTable`:
  - `dataColumn: 'index'` (STT): không sắp xếp, không đổi độ rộng, không ghim, không ẩn.
  - **`dataColumn: 'actions'` (mới)** cho cột Thao tác: mặc định **ghim phải**, độ rộng cố định, không sắp xếp, không ẩn. Đúng quy tắc "cột thao tác có chiều rộng cố định" ở mục 11.
- **Sắp xếp với bảng phân trang phía server:** `DataTable` chỉ sắp xếp được trang đang hiển thị. Vì vậy:
  - Bảng phân trang server **chỉ bật sắp xếp cho cột có `sortKey`** (API hỗ trợ `sort`).
  - Không có API thì cột đó không hiện nút sắp xếp. Không được sắp xếp từng trang vì sẽ gây hiểu nhầm.
  - Danh sách API cần bổ sung tham số `sort` lập ở bước 4.4.

### 3.3. Ẩn/hiện cột (mới)
- Thêm mục **"Ẩn cột"** vào menu ba chấm của từng cột, và mục **"Hiện lại tất cả cột"** (kèm số cột đang ẩn).
- Lưu cột ẩn trong cùng layout (`Layout` thêm `hidden: Record<string, boolean>`, tăng `version: 2`, đọc được dữ liệu `version: 1` cũ).
- Không cho ẩn đến mức còn dưới 2 cột dữ liệu; cột STT và Thao tác không ẩn được.
- Card mobile **luôn hiển thị đủ cột**, vì `PROJECT_RULES.md` yêu cầu card giữ nguyên đầy đủ dữ liệu.

### 3.4. Nhớ bố cục theo người dùng, không phải truyền tay
- Hiện page phải tự truyền `layoutPersistence={{ mode: 'local', scopeKey: user.id }}`. Đổi thành: `DataTable` tự lấy `user.id` từ `useAuthStore`. Page **chỉ cần `tableId`**.
- `tableId` bắt buộc khi `columnTools` bật. Nếu thiếu, cảnh báo trong console ở môi trường dev và không lưu bố cục.
- Quy ước đặt tên `tableId`: `<feature>.<bảng>`, ví dụ `iot-incidents.list`, `reports.debt`.

### 3.5. Giãn đầy chiều ngang
- Giữ cơ chế chia phần dư hiện có. Thêm `grow?: number` cho cột (mặc định 1; STT và Thao tác bằng 0), để cột mô tả dài như "Loại sự cố & Lý do" nhận nhiều phần dư hơn cột ngày.
- Kéo giãn một cột thì các cột khác không bị co dưới `minWidth`; tổng vượt vùng chứa thì cuộn ngang nội bộ, đúng mục 11.

### 3.6. Hỗ trợ thêm để thay được `ResponsiveTable` và các bảng báo cáo
- `renderCard?: (row, index) => ReactNode`: card mobile tùy biến (chuyển từ `ResponsiveTable`). Không truyền thì dùng card tự sinh như hiện tại.
- `footerRow?: ReactNode | DataTableColumn-based summary`: dòng tổng cuối bảng cho các báo cáo (tổng nợ, tổng doanh thu…), sticky ở đáy vùng cuộn.
- `pagination={false}` đã có sẵn, dùng cho bảng trong modal và báo cáo top-N.

### 3.7. Kiểu dữ liệu và bản dịch
- `src/common/types/data-table.type.ts`: thêm `columnTools`, `grow`, `renderCard`, `footerRow`, giá trị `dataColumn: 'actions'`, layout v2.
- `src/app/i18n/locales/vi.ts` / `en.ts`: thêm `dataTable.hideColumn`, `dataTable.showAllColumns`, `dataTable.hiddenColumns`.

## 4. Áp dụng cho từng màn hình

### 4.1. Nhóm A: đã dùng `DataTable` (thay đổi nhỏ)
Mỗi bảng cần:
1. Thêm `tableId`.
2. Gắn `dataColumn: 'actions'` cho cột Thao tác.
3. Bỏ `features.pinning/resizing` và `layoutPersistence` viết tay nếu có, vì đã thành mặc định.
4. Thêm `sortKey` cho cột có API hỗ trợ sắp xếp.
5. Rà lại `minWidth` / `width` cho hợp lý sau khi bảng đã giãn đầy.

| Bảng | tableId đề xuất |
|---|---|
| Giám sát sự cố IoT (`IotIncidentTable`) | `iot-incidents.list` |
| Thiết bị IoT (`IotDeviceTable`) | `iot-devices.list` |
| Quản lý điện nước (`UtilityRoomTable`) | `utility-management.rooms` |
| Người dùng & phân quyền (`AccessControlUsersTable`) | `access-control.users` |
| Nhật ký (`AuditLogTable`, `AuditLogsTable`) | `access-control.audit`, `audit-logs.list` |
| Quản lý thông báo (`NotificationManagementTable`) | `notifications.management` |
| Hồ sơ cư trú (`RecordsTable`) | `records.list` |
| Yêu cầu chuyển phòng (`RoomTransferRequestsTable`) | `room-transfer.list` |
| Yêu cầu hỗ trợ/bảo trì (`SupportMaintenanceTable`) | `support-maintenance.list` |
| Nháp phòng khi tạo tầng (`FloorRoomDraftTable`) | `floors.room-draft` (cân nhắc `columnTools={false}`) |
| Sinh viên, Tòa, Tầng, Phòng, Tài sản, Biểu giá | giữ `tableId` hiện có; chỉ bỏ cấu hình viết tay |

### 4.2. Nhóm B: `ResponsiveTable` (phân hệ sinh viên)
- Viết lại `ResponsiveTable` thành **lớp bọc mỏng gọi `DataTable`**: truyền `renderCard`, mặc định `columnTools={false}`, vì màn hình sinh viên đơn giản và đa số xem trên mobile.
- Như vậy 6 màn hình sinh viên **không phải sửa code page**, mà vẫn được sửa lỗi giãn đầy và cùng style.
- Khi đã ổn định thì đánh dấu `ResponsiveTable` là deprecated; màn hình mới dùng thẳng `DataTable`.
- Riêng `student-utilities/ConsumptionHistoryCard` (bảng trong card) và `check-in/AssetChecklist` (có ô nhập liệu): kiểm tra kỹ, vì ô nhập trong dòng phải không kích hoạt `onRowClick`. `DataTable` đã bỏ qua click vào `input/select/button`.

### 4.3. Nhóm C: chuyển `<table>` tự viết sang `DataTable`
Mỗi bảng:
1. Tách thành component trong `src/features/<feature>/components/<Tên>Table.tsx`, đúng quy tắc "page không khai báo bảng trực tiếp".
2. Khai báo `columns` và dùng `DataTable` có `tableId` và `pagination`.
3. Bỏ phần cuộn ngang, sticky header và phân trang tự viết trong page.

Thứ tự đề xuất, đi từ bảng nhiều người dùng tới bảng ít dùng:
1. `RoomCheckoutRequestsPage` → `room-checkout-requests/components/RoomCheckoutRequestsTable.tsx`. Cùng nhóm "Quản lý yêu cầu" với chuyển phòng/hỗ trợ đã dùng `DataTable`.
2. `PaymentManagementPage` (4 bảng) → `payments/components/*Table.tsx`.
3. `RegistrationCampaignsPage` (3 bảng) → `registration-campaigns/components/*Table.tsx`.
4. `RegulationsPage` → `regulations/components/RegulationsTable.tsx`.
5. 5 trang báo cáo (`Debt`, `Occupancy`, `Room`, `Utility`, `Revenue`) → `reports/components/*Table.tsx`, dùng `footerRow` cho dòng tổng. `UtilityReportPage` nhiều cột nên đặt `minWidth` và ghim cột Phòng bên trái mặc định.
6. `RoomTelemetryDetailModal` → `DataTable` với `pagination={false}`, `columnTools={false}`, chiều cao cố định trong modal.
7. `CampaignInfo` **không chuyển**, vì là bảng thông tin nhãn–giá trị.

### 4.4. API cần hỗ trợ sắp xếp phía server (phối hợp repo server)
Liệt kê trong quá trình làm 4.1 và 4.3: bảng phân trang server nào cần sắp xếp theo cột nào, rồi thêm tham số `sort` (ví dụ `sort=createdAt,desc`) vào API tương ứng. Cột chưa có API thì không bật sắp xếp (xem 3.2).

## 5. Thứ tự triển khai và ước lượng

| Bước | Nội dung | Ước lượng |
|---|---|---|
| 1 | Sửa lỗi co bảng (3.1); kiểm tra nhanh Giám sát sự cố IoT và vài bảng nhóm A | 0,5 ngày |
| 2 | `DataTable`: `columnTools` mặc định, cột `actions`, tự lấy scope người dùng, `grow` (3.2, 3.4, 3.5) | 1 ngày |
| 3 | Ẩn/hiện cột, layout v2 (3.3) | 0,5–1 ngày |
| 4 | Áp dụng nhóm A (4.1) | 1 ngày |
| 5 | `renderCard`, `footerRow`; viết lại `ResponsiveTable` (3.6, 4.2) | 1 ngày |
| 6 | Chuyển nhóm C (4.3), mỗi file một commit | 2–3 ngày |
| 7 | Bổ sung `sort` phía server cho các cột cần (4.4) | tùy số lượng |

Mỗi bước là một commit/PR riêng, để dễ xem lại và hoàn tác.

## 6. Tiêu chí nghiệm thu

Mỗi màn hình có bảng, ở desktop 1366px và 1920px:
- [ ] Bảng **giãn đầy chiều ngang**; thiếu chỗ thì cuộn ngang trong vùng bảng, không cuộn cả trang.
- [ ] Có menu ba chấm ở các cột (trừ STT và Thao tác): ghim trái/phải, bỏ ghim, đặt lại độ rộng, đặt lại bố cục, ẩn cột; có mục hiện lại cột.
- [ ] Kéo được mép cột để đổi độ rộng; tải lại trang vẫn giữ bố cục; đăng nhập tài khoản khác thì bố cục riêng.
- [ ] Sắp xếp chỉ xuất hiện ở cột sắp xếp đúng được: client sort với bảng không phân trang server, hoặc có `sortKey` với bảng phân trang server.
- [ ] Cột Thao tác ghim phải, độ rộng cố định, nút không xê dịch khi dữ liệu đổi.
- [ ] Giữ đúng mục 11 `PROJECT_RULES.md`: STT, căn giữa header, viền ô, hover dòng, sticky header, badge `status-badge`.
- [ ] Mobile (375–420px): hiển thị card đầy đủ dữ liệu và hành động như trước.
- [ ] Light/dark theme đều đúng màu semantic.
- [ ] `npx tsc -b`, `npm run lint` sạch.

## 7. Rủi ro và lưu ý
- **Bố cục đã lưu cũ (`version: 1`)** của 7 bảng đang bật thao tác cột phải đọc được sau khi lên `version: 2`, nếu không người dùng mất cài đặt ghim/độ rộng.
- **Ẩn cột quan trọng** có thể khiến người dùng tưởng mất dữ liệu: luôn hiện số cột đang ẩn ở menu và cho "Hiện lại tất cả cột".
- **Bảng có ô nhập liệu** (`AssetChecklist`, `FloorRoomDraftTable`, `TariffTierEditor`): kiểm tra click/focus trong ô không kích hoạt sắp xếp hay chọn dòng, và resize không làm mất focus.
- **Hiệu năng**: báo cáo có thể nhiều dòng; giữ phân trang, không render hết một lần.
- **Server sort**: không bật sắp xếp giả trên trang hiện tại cho bảng phân trang server (xem 3.2).

## Trạng thái thực hiện (04/10/2026)

- [x] Sửa gốc lỗi bảng bị co (`minWidth` → `max(100%, N)`), thêm ẩn/hiện cột, `columnTools`, `summaryRow`, `renderCard`, layout lưu theo user.
- [x] Nhóm A: bổ sung `tableId`, `dataColumn: 'actions'` cho các bảng đã dùng DataTable.
- [x] Nhóm B: thay `ResponsiveTable` bằng `DataTable` (trừ màn đăng ký KTX).
- [x] Nhóm C: Trả phòng, Nội quy, Quản lý thanh toán (4 bảng), 5 trang báo cáo (có dòng tổng), modal chi tiết điện nước.
- [ ] Chưa làm: `registration-campaigns` (quản lý đợt đăng ký) — chờ xác nhận có thuộc phạm vi "màn hình đăng ký KTX" hay không.
- Loại trừ: `dormitory-registration` (RoomTable, CampaignInfo).
