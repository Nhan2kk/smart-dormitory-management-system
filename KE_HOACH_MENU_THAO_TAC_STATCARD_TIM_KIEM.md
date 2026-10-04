# Kế hoạch: Menu thao tác dạng icon, StatCard dùng chung, thanh tìm kiếm + tìm kiếm nâng cao

> Phạm vi: repo FE `smart-dormitory-management-system`.
> **Loại trừ**: màn đăng ký KTX của sinh viên (`features/dormitory-registration`), như các đợt trước.
> Màn **Quản lý đợt đăng ký** (`features/registration-campaigns`) được đánh dấu *(cần xác nhận)* vì chưa rõ có thuộc "màn đăng ký KTX" hay không.

Gồm 4 hạng mục, làm theo thứ tự vì hạng mục sau dùng nền của hạng mục trước:

| # | Hạng mục | Kết quả |
|---|---|---|
| A | Lớp nổi (popover) không bị chìm dưới bảng | `FloatingLayer` + hook định vị dùng chung |
| B | Cột thao tác → icon menu, hover hiện menu | `RowActionMenu` + helper cột `actions` |
| C | Thẻ thống kê dùng chung, nhiều màu | `StatCard` + `StatCardGrid` |
| D | Ô tìm kiếm + nút Tìm kiếm + Tìm kiếm nâng cao | `SearchToolbar` + `AdvancedSearchDialog` |

---

## A. Sửa lỗi menu/popover bị chìm dưới bảng (làm trước)

### Nguyên nhân (đã kiểm tra trong code)

- Menu cột của `DataTable` (`DataTable.tsx:543`) là `absolute z-30` nằm **bên trong** vùng cuộn `overflow-auto` của bảng → bị cắt khi chạm mép dưới/phải của bảng (ảnh 1: menu cột "Phòng / Thiết bị").
- Menu thao tác ở `AccessControlUsersTable.tsx:124` cũng là `absolute top-full` hiện bằng CSS hover → dòng cuối bảng bị cắt mất menu (ảnh 2: chỉ còn thấy nút "•••").
- `Dropdown` dùng chung (`Dropdown.tsx:68`) cũng `absolute` → khi đặt trong bảng/modal có `overflow` cũng bị cắt.
- `position: absolute` luôn bị `overflow: auto/hidden` của phần tử cha cắt; tăng `z-index` **không** giải quyết được.

### Giải pháp

Render lớp nổi ra ngoài bảng bằng `createPortal(…, document.body)`, dùng `position: fixed`, tính tọa độ từ `getBoundingClientRect()` của nút kích hoạt. Không thêm thư viện (dự án chưa có floating-ui; tự viết ~80 dòng là đủ).

**File mới**

- `src/common/hooks/useFloatingPosition.ts`
  - Input: `anchorRef`, `open`, `placement` (`bottom-end` mặc định), `offset` (4px).
  - Tự **lật lên trên** nếu dưới không đủ chỗ; **dịch ngang** để không tràn mép màn hình (padding 8px).
  - Cập nhật vị trí khi `scroll` (capture, để bắt cả vùng cuộn của bảng) và `resize`; dùng `requestAnimationFrame`.
  - Đóng khi nút kích hoạt bị cuộn ra khỏi vùng nhìn thấy.
- `src/common/components/FloatingLayer/FloatingLayer.tsx`
  - Portal + `fixed` + `z-[90]`. Thứ tự lớp chung: header bảng 20, sidebar 40, modal 80, **lớp nổi 90**, toast 100. Lớp nổi phải nằm trên modal, vì menu có thể mở bên trong modal.
  - Đóng khi click ra ngoài, bấm `Esc`, hoặc đổi route.
  - Hỗ trợ dark mode bằng token sẵn có (`bg-surface`, `border-app-border`).

**Áp dụng lại cho**

1. Menu cột của `DataTable` (ghim, ẩn, độ rộng…).
2. `Dropdown` dùng chung.
3. `RowActionMenu` (hạng mục B).

**Tiêu chí xong**: mở menu ở **dòng cuối** và **cột cuối** của bảng đều hiện đủ, không bị cắt; trong modal cũng vậy; cuộn bảng thì menu bám theo nút hoặc tự đóng.

---

## B. Cột "Thao tác" → icon menu, hover hiện menu

### Chọn icon

Dùng **`Ellipsis`** của lucide-react (dấu "⋯" nằm ngang, tên cũ là `MoreHorizontal`):

- Đây là biểu tượng quen thuộc nhất cho "thêm thao tác trên dòng" (Gmail, Notion, GitHub, Ant Design…). Ảnh 2 cũng đang dùng kiểu này.
- Khác với `EllipsisVertical` (⋮) đang dùng cho **menu cột** ở header bảng, nên người dùng phân biệt được menu của dòng và menu của cột.
- Nút 32×32, bo tròn, nền trong suốt, khi hover hoặc đang mở thì nền `bg-surface-muted`. `aria-label` = "Thao tác" / "Actions".

### Hành vi

| Tình huống | Hành vi |
|---|---|
| Chuột (`pointer: fine`) | Hover nút → mở sau 120 ms; rời nút/menu → đóng sau 200 ms (có "cầu nối" để kịp di chuột từ nút sang menu) |
| Cảm ứng (`pointer: coarse`) | Chạm để mở/đóng (không có hover) |
| Bàn phím | `Enter`/`Space`/`↓` mở và focus mục đầu; `↑`/`↓` chuyển mục; `Esc` đóng và trả focus về nút |
| Click vào mục | Chạy thao tác, đóng menu, **không** kích hoạt `onRowClick` của dòng (`stopPropagation`) |
| Mở menu khác | Menu đang mở tự đóng (mỗi lúc chỉ mở 1 menu) |

### Component

`src/common/components/RowActionMenu/RowActionMenu.tsx`

```ts
type RowAction = {
  key: string
  label: string
  icon?: LucideIcon
  onClick: () => void
  tone?: 'default' | 'danger'   // danger: chữ đỏ, tách bằng divider
  disabled?: boolean
  disabledReason?: string        // hiện tooltip khi disabled
  hidden?: boolean               // ẩn hẳn theo điều kiện/trạng thái
  permission?: Permission        // tự bọc PermissionGate
  dividerBefore?: boolean
}
```

- Nếu sau khi lọc `hidden`/`permission` không còn mục nào thì không render nút. Trên bảng sẽ hiện "—".
- Các mục `danger` (Xóa, Hủy, Vô hiệu hóa…) luôn ở cuối và có divider phía trên.
- Helper `createActionsColumn<T>(t, getActions: (row) => RowAction[])` trả về `DataTableColumn` chuẩn: `key/dataColumn: 'actions'`, rộng 64px, căn giữa, ghim phải, `hideOnCard: true`. Như vậy các bảng không phải lặp cấu hình.
- **Mobile card** của `DataTable`: thay khu nút thao tác hiện tại bằng cùng `RowActionMenu` ở góc phải card.

### Danh sách bảng cần đổi

| # | Màn hình / file | Thao tác hiện tại | Ghi chú |
|---|---|---|---|
| 1 | Giám sát sự cố IoT – `iot-incidents/components/IotIncidentTable.tsx` | Xem, Tiếp nhận, Xử lý (3 nút, đang bị cắt chữ) | Tiếp nhận ẩn khi khác `OPEN`, Xử lý ẩn khi `RESOLVED` |
| 2 | Thiết bị IoT – `iot-devices/components/IotDeviceTable.tsx` | Ping, Chỉnh sửa, Xóa | Xóa = danger; title đang viết cứng tiếng Việt → chuyển i18n |
| 3 | Phân quyền người dùng – `access-control/components/AccessControlUsersTable.tsx` | Menu hover tự viết (Phân quyền, Khóa/Mở) | Thay bằng `RowActionMenu` (sửa luôn lỗi bị cắt); header "Thao tác" đang viết cứng → i18n |
| 4 | Quản lý thông báo – `notifications/components/NotificationManagementTable.tsx` | Xem, Phát hành, Hủy | Hủy = danger |
| 5 | Nội quy – `regulations/components/RegulationsTable.tsx` | Tải xuống, Sửa, Xóa | Sửa/Xóa theo quyền `REGULATION_MANAGE` |
| 6 | Quản lý thanh toán (3 tab) – `payments/components/PaymentTables.tsx` | 1 nút "⋮" chưa có menu thật | Định nghĩa các mục thật (Xem chi tiết, Gửi nhắc nợ…) hoặc tạm chỉ có "Xem chi tiết" |
| 7 | Tài sản (2 bảng) – `assets/components/AssetTables.tsx` | Xem | |
| 8 | Tòa nhà – `buildings/components/BuildingTable.tsx` | Xem | |
| 9 | Tầng – `floors/components/FloorTable.tsx` | Xem | |
| 10 | Phòng – `rooms/components/RoomTable.tsx` | Xem | |
| 11 | Hồ sơ cư trú (quản lý) – `records/components/RecordsTable.tsx` | Xem | |
| 12 | Yêu cầu trả phòng – `room-checkout-requests/components/RoomCheckoutRequestsTable.tsx` | Xem, "⋮" (chưa có chức năng) | Bỏ nút "⋮" rỗng |
| 13 | Quản lý điện nước – `utility-management/components/UtilityRoomTable.tsx` | Xem đo đạc | title viết cứng → i18n |
| 14 | Cấu hình giá điện nước – `utility-tariff/components/TariffListTable.tsx` | Xem cấu hình | |
| 15 | Hóa đơn của sinh viên – `bills/pages/StudentBillsPage.tsx` | Thanh toán | Có thể giữ nút "Thanh toán" chính (xem lưu ý bên dưới) |
| 16 | Hồ sơ cư trú của sinh viên – `records/pages/StudentResidencyRecordPage.tsx` | Xem, Tải xuống, Sao chép, Tải lại (4 nút) | |
| 17 | Quản lý đợt đăng ký – `registration-campaigns/pages/RegistrationCampaignsPage.tsx` *(cần xác nhận)* | Xem, Sửa, Đóng đợt, Hủy (đang dùng nhầm icon "⋮" cho "Đóng đợt") | Bảng HTML thủ công, nên chuyển sang `DataTable` cùng lúc |

**Không đổi** (cột "thao tác" là ô nhập liệu trong form, không phải danh sách):

- `floors/components/FloorRoomDraftTable.tsx`: xóa dòng nháp.
- `utility-tariff/components/TariffTierEditor.tsx`: xóa bậc giá.
- `check-in/components/AssetChecklist.tsx`: nút "Đạt / Báo lỗi" là bước kiểm tra chính của sinh viên. Gom vào menu sẽ thêm 1 lần bấm cho mỗi tài sản, nên giữ nguyên.

**Cần chốt 1 quy ước**: bảng chỉ có **1 thao tác "Xem"** và dòng đã click được để mở chi tiết (các mục 7–14) thì vẫn chuyển sang menu cho **đồng nhất**, đúng yêu cầu. Riêng thao tác chính của sinh viên ("Thanh toán" ở mục 15) đề xuất giữ là nút chữ nổi bật, các thao tác phụ cho vào menu.

---

## C. Component thẻ thống kê `StatCard` dùng chung

### Thiết kế (theo ảnh mẫu)

```
┌───────────────────────────────────────┐  nền nhạt theo màu + viền mảnh cùng màu
│ [icon]  Sinh viên đang lưu trú        │  ô icon bo góc, nền đậm hơn nền thẻ
│                                       │
│ 2.456                                 │  giá trị lớn, đậm (text-[28px])
│ [↑ 2.1% so với tháng trước]           │  "pill" thông tin phụ, màu theo ngữ nghĩa
│                               ~~~~~~~ │  sóng trang trí mờ ở góc dưới phải (SVG)
└───────────────────────────────────────┘
```

**Màu (`tone`)** dùng token có sẵn (`--color-primary`, `--color-success`, `--color-warning`, `--color-danger`, `--color-accent`, `--palette-sky/violet`) qua `color-mix`, nên tự đúng ở dark mode:

| tone | Màu | Dùng cho |
|---|---|---|
| `blue` | primary/sky | số lượng chung (sinh viên, phòng) |
| `green` | success | tỷ lệ, hoàn thành, đã thanh toán |
| `orange` | warning | chờ duyệt, đang xử lý |
| `red` | danger | quá hạn, nguy hiểm, sự cố mở |
| `violet` | accent | hồ sơ hoàn tất, thông tin khác |
| `neutral` | surface-muted | thẻ phụ, không nhấn mạnh |

### API (linh hoạt 1–3 thông tin)

```ts
type StatCardProps = {
  label: string
  value: ReactNode
  icon: LucideIcon
  tone?: 'blue' | 'green' | 'orange' | 'red' | 'violet' | 'neutral'
  // Thông tin phụ dạng pill: xu hướng tăng/giảm hoặc icon + chữ tự do
  trend?: { value: number; label: string; direction?: 'up' | 'down'; positiveIsGood?: boolean }
  note?: { icon?: LucideIcon; text: string; tone?: Tone }
  // 0–2 dòng phụ dạng "nhãn: giá trị", ví dụ "Nam 120 · Nữ 90"
  meta?: Array<{ label: string; value: ReactNode }>
  size?: 'md' | 'sm'          // sm cho màn có 5–6 thẻ hoặc khu vực hẹp
  loading?: boolean           // skeleton
  onClick?: () => void        // có thì thành button (ví dụ lọc nhanh theo trạng thái), có focus ring
  decoration?: boolean        // sóng góc phải, mặc định true
}
```

- **Cách tính 1–3 thông tin**: `value` là thông tin 1. Thông tin 2 là `trend` hoặc `note` (pill). Thông tin 3 là `meta` (tối đa 2 cặp nhãn–giá trị trên 1 dòng).
- `trend.positiveIsGood=false` đảo màu: ví dụ "quá hạn tăng" hiện đỏ dù mũi tên đi lên.
- `StatCardGrid`: lưới responsive 1 → 2 → 3/4/5 cột theo số thẻ; ở mobile cho phép cuộn ngang dạng carousel nếu có hơn 4 thẻ.
- File: `src/common/components/StatCard/StatCard.tsx`, `StatCardGrid.tsx`; type đặt trong `common/types/stat-card.type.ts`. Thay thế type `StatCardProps` cũ.
- Sóng trang trí là 1 SVG inline dùng `currentColor` với opacity 0.12–0.18, `aria-hidden`.

### Màn hình cần thay

| # | Màn hình | Hiện tại | Đề xuất thẻ |
|---|---|---|---|
| 1 | Dashboard quản lý – `dashboard/pages/DashboardPage.tsx` | `DashboardKpiCard` + `dashboard/components/StatCard.tsx` | Gom về `StatCard`, xóa 2 component cũ |
| 2 | Dashboard sinh viên – `student-dashboard/pages/StudentDashboardPage.tsx` | Khối số tự viết | `StatCard` (`sm`) |
| 3 | Danh sách sinh viên – `students/pages/StudentList.tsx` | 1 thẻ "Tổng sinh viên" | Tổng (blue) + `meta` Nam/Nữ; thêm thẻ Đang lưu trú (green) |
| 4 | Tòa nhà – `buildings/pages/BuildingsPage.tsx` | Mảng thống kê tự viết | 4 thẻ: Tầng, Phòng, Phòng trống, Lấp đầy |
| 5 | Tầng – `floors/pages/FloorsPage.tsx` | 5 chỉ số tự viết | 5 thẻ `sm` |
| 6 | Phòng – `rooms/pages/RoomsPage.tsx` | 4 chỉ số tự viết | 4 thẻ |
| 7 | Giám sát sự cố IoT – `iot-incidents/components/IotIncidentSummary.tsx` | 4 thẻ tự viết | Tổng (blue), Chưa xử lý (red), Đang xử lý (orange), Đã giải quyết (green); `onClick` lọc nhanh theo trạng thái |
| 8 | Thiết bị IoT – `iot-devices/components/IotDeviceSummary.tsx` | Thẻ tự viết | `StatCard` |
| 9 | Quản lý điện nước – `utility-management/components/UtilityManagementSummary.tsx` | Thẻ tự viết | `StatCard` |
| 10 | Quản lý thanh toán – `payments/pages/PaymentManagementPage.tsx` | 4 ô tổng | Tổng / Đã thu / Chưa thu / Quá hạn, `onClick` lọc |
| 11 | Báo cáo công nợ – `reports/pages/DebtReportPage.tsx` | `DebtMetricCard` | `StatCard` |
| 12 | Báo cáo doanh thu – `reports/pages/RevenueReportPage.tsx` | `RevenueMetricCard` | `StatCard` + `trend` so kỳ trước |
| 13 | Báo cáo phòng – `reports/pages/RoomReportPage.tsx` | `RoomMetricCard` | `StatCard` |
| 14 | Báo cáo điện nước – `reports/pages/UtilityReportPage.tsx` | `UtilityMetricCard` (5 thẻ) | `StatCard` (`sm`) |
| 15 | Báo cáo lấp đầy – `reports/pages/OccupancyReportPage.tsx` | `MetricCard` (5 thẻ) | `StatCard` (`sm`) |
| 16 | Điện nước của sinh viên – `student-utilities/components/UtilitySummaryCards.tsx`, `UtilityMonthlyOverview.tsx` | Thẻ tự viết | `StatCard` |

Không thuộc phạm vi: các khối tóm tắt dạng "chi tiết" như `CheckoutRefundSummary`, `RoomSummary/MeterSummary` (nhận phòng), `SelectionSummary` (đăng ký KTX, loại trừ). Đây là bảng kê nội dung, không phải chỉ số.

---

## D. Thanh tìm kiếm: ô tìm + nút "Tìm kiếm" + "Tìm kiếm nâng cao"

### Quy tắc áp dụng

- Màn có **hơn 2 trường lọc/tìm kiếm** (tính cả ô từ khóa): hiển thị **ô từ khóa + nút Tìm kiếm + nút Tìm kiếm nâng cao**. Các trường còn lại chuyển vào hộp thoại nâng cao.
- Màn có **2 trường trở xuống**: giữ nguyên dạng inline (đã đủ gọn).
- **Tab trạng thái** dạng nút (ví dụ "Tất cả (12) / Chờ xử lý (3)") không tính là trường lọc và vẫn giữ trên thanh, vì đó là lọc nhanh.

### Component (tổng quát hóa từ `students/components/StudentFilters.tsx`, vốn đã đúng mẫu trong ảnh)

`src/common/components/SearchToolbar/SearchToolbar.tsx`

```
[🔍 Tìm theo mã, họ tên hoặc email...] [Tìm kiếm] [⚙ Tìm kiếm nâng cao (2)]   ...slot phải (Xuất file, Thêm mới)
 Chip bộ lọc đang áp dụng: [Tòa A ✕] [Chờ duyệt ✕]  Xóa tất cả
```

- Props: `keyword`, `onSearch(keyword)`, `placeholder`, `advancedFields` (render-prop chứa form), `activeFilters: Array<{ key, label, onRemove }>`, `onReset`, `actions` (slot bên phải).
- Ô từ khóa: `Enter` = tìm; có nút ✕ xóa nhanh. Bỏ debounce tự tìm khi gõ để hành vi giống ảnh (bấm "Tìm kiếm" mới tìm). Riêng các màn đang tìm khi gõ thì chuyển sang bấm mới tìm cho đồng nhất.
- Nút "Tìm kiếm nâng cao": icon `SlidersHorizontal`, badge số bộ lọc đang bật. Mobile hiện chữ ngắn "Nâng cao".
- **Chip bộ lọc đang áp dụng** hiện dưới thanh, mỗi chip có ✕ để bỏ riêng. Không có chip này thì người dùng không biết các bộ lọc đã bị giấu vào hộp thoại.
- `AdvancedSearchDialog`: dùng lớp nổi chung (modal), form lưới 2 cột (mobile 1 cột). Chỉnh trên **bản nháp**, chỉ áp dụng khi bấm "Áp dụng"; có nút "Đặt lại"; `Esc` hoặc click nền thì đóng mà không áp dụng; tự focus trường đầu tiên.
- Áp dụng bộ lọc thì về trang 1.
- Khoảng ngày (từ–đến) dùng 1 trường `DateRangeField` chung trong hộp thoại.
- i18n: `common.search.apply`, `common.search.advanced`, `common.search.advancedShort`, `common.search.reset`, `common.search.clearAll`, `common.search.activeFilters`.

### Danh sách màn cần đổi (hơn 2 trường)

| # | Màn hình | Trường hiện tại | Ô từ khóa | Vào "nâng cao" |
|---|---|---|---|---|
| 1 | Quản lý thanh toán – `payments/pages/PaymentManagementPage.tsx` | từ khóa, tòa, trạng thái, loại phí, phương thức, năm học, học kỳ, khoảng ngày (tùy tab) | mã SV, họ tên, mã GD/HĐ | các trường còn lại theo từng tab |
| 2 | Tài sản – `assets/pages/AssetsPage.tsx` | từ khóa, tòa nhà, tình trạng, trạng thái | mã, tên tài sản | tòa, tình trạng, trạng thái |
| 3 | Phòng – `rooms/pages/RoomsPage.tsx` | từ khóa, tòa, tầng | mã phòng | tòa, tầng |
| 4 | Tầng – `floors/pages/FloorsPage.tsx` | từ khóa, tòa, trạng thái | tên/ký hiệu tầng | tòa, trạng thái |
| 5 | Yêu cầu chuyển phòng – `room-transfer-requests/pages/RoomTransferRequestsPage.tsx` | từ khóa, trạng thái, tòa hiện tại, tòa mong muốn, từ ngày, đến ngày | mã YC, SV | còn lại |
| 6 | Yêu cầu trả phòng – `room-checkout-requests/pages/RoomCheckoutRequestsPage.tsx` | từ khóa, trạng thái, tòa, phòng | mã YC, SV | tòa, phòng (trạng thái giữ dạng tab nếu có) |
| 7 | Yêu cầu sửa chữa – `support-maintenance-requests/pages/SupportMaintenanceRequestsPage.tsx` | từ khóa, trạng thái, tòa, (loại sự cố, ưu tiên) | mã YC, tiêu đề | còn lại |
| 8 | Nội quy – `regulations/pages/RegulationsPage.tsx` | từ khóa, danh mục, trạng thái | tiêu đề | danh mục, trạng thái |
| 9 | Thiết bị IoT – `iot-devices/components/IotDeviceTable.tsx` | từ khóa, tòa, trạng thái | mã thiết bị, phòng | tòa, trạng thái |
| 10 | Giám sát sự cố IoT – `iot-incidents/components/IotIncidentTable.tsx` | phòng, trạng thái, mức độ | phòng | trạng thái, mức độ (hoặc trạng thái lọc qua thẻ StatCard) |
| 11 | Cấu hình giá điện nước – `utility-tariff/pages/UtilityTariffConfigPage.tsx` | tìm kiếm, trạng thái, hiệu lực từ–đến | tên bảng giá | trạng thái, khoảng hiệu lực (cần kiểm tra lại: 2 trường ngày có thể thuộc form tạo mới) |
| 12 | Yêu cầu của sinh viên – `student-requests/pages/StudentRequestsPage.tsx` | từ khóa, loại yêu cầu, từ ngày, đến ngày | mã/tiêu đề | loại, khoảng ngày |
| 13 | Báo cáo công nợ – `reports/pages/DebtReportPage.tsx` | năm học, học kỳ, tòa, danh mục, trạng thái, từ tháng, đến tháng, từ khóa | mã SV, họ tên | còn lại |
| 14 | Báo cáo phòng – `reports/pages/RoomReportPage.tsx` | năm học, học kỳ, tòa, tầng, loại phòng, trạng thái, từ khóa | mã phòng | còn lại |
| 15 | Báo cáo điện nước – `reports/pages/UtilityReportPage.tsx` | tòa, tầng, tháng, phòng, trạng thái TT, từ khóa | phòng | còn lại |
| 16 | Báo cáo doanh thu – `reports/pages/RevenueReportPage.tsx` | năm học, học kỳ, tòa, danh mục, từ tháng, đến tháng | (không có từ khóa) | xem lưu ý báo cáo |
| 17 | Báo cáo lấp đầy – `reports/pages/OccupancyReportPage.tsx` | năm học, học kỳ, tòa, loại phòng, tháng | (không có từ khóa) | xem lưu ý báo cáo |
| 18 | Danh sách sinh viên – `students/components/StudentFilters.tsx` | đã đúng mẫu | | **Chỉ** chuyển sang dùng component chung |
| 19 | Quản lý đợt đăng ký – `registration-campaigns/pages/RegistrationCampaignsPage.tsx` *(cần xác nhận)* | từ khóa, từ ngày, đến ngày, phạm vi | tên đợt | còn lại |

**Lưu ý với báo cáo (13–17)**: kỳ báo cáo (năm học/học kỳ/tháng) quyết định toàn bộ số liệu trên trang. Nếu giấu hết vào hộp thoại thì người dùng không thấy đang xem kỳ nào. Đề xuất: **giữ 1 bộ chọn kỳ báo cáo hiển thị** cạnh ô tìm kiếm, kèm chip mô tả kỳ đang xem (ví dụ "Năm học 2025–2026 · HK2 · T1–T6"). Các trường khác chuyển vào nâng cao. Hai báo cáo không có từ khóa (16, 17) thì thay ô tìm bằng chip kỳ báo cáo + nút "Bộ lọc nâng cao".

**Giữ nguyên (2 trường trở xuống)**: Tòa nhà (từ khóa, trạng thái), Quản lý thông báo (từ khóa, trạng thái), Hộp thư thông báo (từ khóa + tab), Hồ sơ cư trú (loại hồ sơ, sinh viên), Quản lý điện nước (tòa, tháng), Nhật ký hệ thống (từ khóa), Phân quyền (nhóm + từ khóa).

---

## Thứ tự triển khai và ước lượng

| Giai đoạn | Việc | Ước lượng |
|---|---|---|
| 1 | A: `useFloatingPosition` + `FloatingLayer`; áp vào menu cột `DataTable` và `Dropdown` | 0,5 ngày |
| 2 | B: `RowActionMenu` + `createActionsColumn` + mobile card; đổi 16 bảng (17 nếu xác nhận đợt đăng ký) | 1 ngày |
| 3 | C: `StatCard` + `StatCardGrid`; thay 16 màn, xóa 7 component thẻ cũ | 1 ngày |
| 4 | D: `SearchToolbar` + `AdvancedSearchDialog` + `DateRangeField`; đổi 18 màn (19 nếu xác nhận) | 1,5 ngày |
| 5 | Rà i18n (vi/en) cho mọi chữ mới; các title/header viết cứng gặp trên đường đi (IotDeviceTable, UtilityRoomTable, AccessControlUsersTable) | 0,5 ngày |

## Kiểm thử

- `npx tsc -b`, `npx eslint src --quiet`, `prettier --check`, `npm run build` đều sạch.
- Thủ công trên mỗi bảng: mở menu thao tác ở dòng **đầu / giữa / cuối**, cột ghim phải, bảng trong modal; menu hiện đủ, không bị cắt; hover/rời chuột/bàn phím/chạm đúng như bảng hành vi ở mục B.
- Màn hẹp 375px: menu không tràn mép; thẻ StatCard xếp đúng; thanh tìm kiếm xuống dòng hợp lý.
- Dark mode: màu thẻ, menu, hộp thoại đọc được.
- Chuyển ngôn ngữ vi ↔ en: không còn chữ viết cứng.
- Bộ lọc nâng cao: áp dụng → về trang 1, chip hiện đúng; bỏ chip → dữ liệu cập nhật; "Đặt lại" xóa sạch.

## Quyết định đã chốt (04/10/2026)

1. **Quản lý đợt đăng ký** (`registration-campaigns`): làm luôn ở cả B, C, D; chuyển bảng thủ công sang `DataTable`.
2. **Chỉ có 1 thao tác**: hiển thị thẳng thao tác đó ra ngoài (nút icon có tooltip), **không** dùng menu hover. `RowActionMenu` tự xử lý: còn 1 mục hiển thị → nút trực tiếp; từ 2 mục → icon `Ellipsis` + menu.
3. **Báo cáo**: giữ bộ chọn kỳ báo cáo hiển thị như đề xuất ở mục D.
4. **Quản lý thanh toán**: bỏ cột thao tác và bỏ cột checkbox ở cả 3 bảng.

## Trạng thái thực hiện (04/10/2026)

- [x] **A** `useFloatingPosition` + `FloatingLayer` (portal, `fixed`, tự lật, bám khi cuộn); áp vào menu cột `DataTable` và `Dropdown`.
- [x] **B** `RowActionMenu` + `createActionsColumn`; card mobile hiện thao tác ở góc phải.
  - Menu (≥2 thao tác): Sự cố IoT, Thiết bị IoT, Phân quyền, Quản lý thông báo, Nội quy, Đợt đăng ký (đã chuyển sang `DataTable`).
  - Nút trực tiếp (1 thao tác): Tài sản (2 bảng), Tòa, Tầng, Phòng, Hồ sơ cư trú (QL + SV), Trả phòng (bỏ nút "⋮" rỗng), Điện nước, Giá điện nước.
  - Quản lý thanh toán: đã bỏ cột thao tác và cột checkbox ở cả 3 bảng.
  - Giữ nguyên: Hóa đơn SV (nút "Thanh toán"), 3 bảng dạng form.
- [x] **C** `StatCard` + `StatCardGrid` (6 tone, trend/note/meta, bấm để lọc). Đã thay: Dashboard QL, Sinh viên, Tòa, Tầng, Phòng, Sự cố IoT (bấm lọc), Thiết bị IoT, Điện nước QL, Thanh toán (bấm lọc), 5 báo cáo, Điện nước SV (2 khối), Yêu cầu SV. Không đổi Dashboard SV (bố cục widget riêng).
- [x] **D** `SearchToolbar` + `SearchField/SearchSelect/SearchDateRange` + chip bộ lọc. Đã áp dụng: Sinh viên, Tài sản, Phòng, Tầng, Chuyển phòng, Trả phòng, Sửa chữa, Nội quy, Thiết bị IoT, Sự cố IoT, Giá điện nước, Yêu cầu SV, Đợt đăng ký, Thanh toán (4 tab), 5 báo cáo (giữ bộ chọn kỳ hiển thị).
