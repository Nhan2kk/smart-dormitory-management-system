# Kế hoạch cập nhật luồng Đợt đăng ký KTX

> Cập nhật 04/10/2026. Các quyết định đã chốt:
> 1. **Không có bước duyệt**: thanh toán xong là đơn có hiệu lực.
> 2. **Chỉ tiêu cấu hình theo năm học của sinh viên** (năm 1, 2, 3, ...), tính từ năm bắt đầu học.
> 3. Đợt có **3 khoảng thời gian nối tiếp**: đăng ký → nhận phòng → lưu trú.
> 4. **Không có chức năng gia hạn.** Sinh viên đang ở muốn ở tiếp thì **đăng ký mới** như mọi sinh viên khác và được xếp theo năm học để xét chỉ tiêu.
> 5. **Giường được xét trống theo khoảng thời gian lưu trú**, không theo trạng thái hiện tại. Giường đang có người ở nhưng kỳ ở của họ kết thúc trước kỳ mới vẫn đặt được cho kỳ mới.
>
> Phạm vi: server (`RegistrationCampaignService`, `StudentRegistrationCampaignService`, `RegistrationService`,
> `CheckInService`, `RoomCheckoutRequestService`) và FE (`features/registration-campaigns`,
> `features/dormitory-registration`). Đây là plan, **chưa sửa code**.

---

## 1. Hiện trạng

### 1.1. Quy trình đang chạy

```
Quản lý: tạo đợt (thời gian đăng ký, khung nhận phòng, 1 nhóm "ALL", chỉ tiêu tổng, phạm vi tòa)
         UPCOMING → OPEN → CLOSED (hoặc đóng sớm) | hủy khi chưa có đơn | sửa khi chưa mở và chưa có đơn
Sinh viên: đợt đang mở → chọn tòa/tầng/phòng/giường + gói 6 tháng|1 năm
         → kiểm tra công nợ, chưa có đơn PENDING_PAYMENT|PAID|APPROVED, đợt mở, phạm vi, chỉ tiêu tổng, giường AVAILABLE
         → giữ giường 24h → thanh toán → tự APPROVED → hồ sơ lưu trú + biên bản nhận phòng
         → quá hạn thanh toán: job trả giường (EXPIRED) | trả phòng xong: APPROVED → COMPLETED
```

### 1.2. Vấn đề của hiện trạng

| # | Mức | Vấn đề |
|---|---|---|
| H1 | Cao | Sinh viên đang ở (`APPROVED`) bị chặn đăng ký đợt mới ("đã có đăng ký đang hoạt động") cho tới khi trả phòng |
| H2 | Cao | Đợt **không có thời gian lưu trú**; đơn chỉ lưu gói (6 tháng/1 năm), không có ngày bắt đầu/kết thúc ở |
| H3 | Cao | Giường xét theo **trạng thái hiện tại** (`AVAILABLE`), nên giường đang có người ở không đặt được cho kỳ sau dù kỳ ở của họ sắp hết |
| H4 | Cao | Khung nhận phòng chỉ để hiển thị; `CheckInService` không kiểm tra; giường bị giữ vô thời hạn nếu sinh viên không đến |
| H5 | Cao | Nhiều đợt có thể mở chồng thời gian; trang sinh viên chỉ thấy 1 đợt; giường không khóa dòng khi đặt |
| H6 | TB | Chỉ tiêu chỉ có một nhóm `ALL`, chưa phân theo năm học |
| H7 | TB | Chỉ tiêu so với tổng giường, **kể cả giường đang có người và giường `MAINTENANCE`** |
| H8 | TB | Không sửa được đợt đang mở (gia hạn khung đăng ký, tăng chỉ tiêu) |
| H9 | TB | Hủy đợt đã có đơn bị chặn, không có hướng xử lý |
| H10 | TB | Quản lý không xem được danh sách đơn theo đợt; sinh viên không thấy chỉ tiêu còn lại |
| H11 | TB | Thông báo hạn thanh toán hiện giờ ISO thô |
| H12 | Thấp | Còn endpoint duyệt/từ chối và trạng thái `PAID` không dùng tới; job hết hạn không ghi audit; 2 bảng HTML thủ công + `window.confirm` ở màn quản lý; lỗi server chỉ tiếng Việt; lọc ngày chỉ theo ngày bắt đầu đăng ký; tài liệu `FE_REGISTRATION_CAMPAIGN_INTEGRATION.md` đã cũ |

---

## 2. Mô hình mới

### 2.1. Ba khoảng thời gian của một đợt

```
 ┌──── Đăng ký ────┐   ┌── Nhận phòng ──┐   ┌──────────── Lưu trú ────────────┐
 regStart      regEnd  ciStart      ciEnd  stayStart                    stayEnd
```

- **Đăng ký** (`registrationStart` → `registrationEnd`): mọi sinh viên (mới hoặc đang ở) đặt giường và thanh toán.
- **Nhận phòng** (`checkInStart` → `checkInEnd`): sinh viên đến nhận phòng; nằm sau khung đăng ký.
- **Lưu trú** (`stayStart` → `stayEnd`): thời gian ở chính thức, cố định cho mọi sinh viên của đợt, nằm sau khung nhận phòng. Tiền phòng tính theo gói, không phụ thuộc ngày nhận phòng.

### 2.2. Gói thời gian

- Gói `6months`: ở từ `stayStart` đến `stayStart + 6 tháng − 1 ngày`.
- Gói `1year`: ở từ `stayStart` đến `stayEnd`; chỉ bật được khi khoảng lưu trú ≥ 12 tháng trừ dung sai 7 ngày.
- Tiền = giá tháng của phòng × số tháng của gói (giữ như hiện tại).
- Đơn lưu **khoảng ở** `[stayStart, stayEnd của gói]`. Đây là căn cứ để xét giường trống và xét đăng ký đợt sau.

### 2.3. Năm học của sinh viên → nhóm chỉ tiêu

Dữ liệu sinh viên đã có: `course` (ví dụ `2021-2022`, nguồn chính), `enrollmentDate` (dự phòng), `coursePeriod` (ví dụ `2021 - 2025`).

```
academicYear  = năm học chứa stayStart (năm học bắt đầu 01/09, cấu hình được ở server)
namBatDau     = năm đầu của course ("2021-2022" → 2021); nếu thiếu → năm học chứa enrollmentDate
sinhVienNam   = năm đầu của academicYear − namBatDau + 1   → YEAR_1 … YEAR_4, ≥ 5 → YEAR_5_PLUS
```

- Tính theo **năm học của đợt**, không theo ngày đăng ký. Đăng ký thường diễn ra vào hè; sinh viên vừa xong năm 1 phải được xếp vào năm 2.
- Áp dụng như nhau cho sinh viên mới và sinh viên đang ở. Sinh viên đang ở đăng ký lại cũng chiếm chỉ tiêu của nhóm năm tương ứng.
- Chặn kèm lý do khi: không xác định được năm bắt đầu; kết quả ≤ 0; nhóm tương ứng không bật trong đợt; `academicYear` vượt năm kết thúc của `coursePeriod`.
- Đơn **lưu nhóm năm lúc đăng ký** (`audienceCode`) để đếm chỉ tiêu và không đổi nếu hồ sơ bị sửa sau này.

### 2.4. Giường trống theo khoảng thời gian

Một giường **đặt được cho đợt** khi:

1. Giường dùng được: thuộc phạm vi đợt, tòa `ACTIVE`, phòng và giường không `MAINTENANCE`.
2. **Không có lưu trú hoặc đơn hiệu lực** (`PENDING_PAYMENT`, `APPROVED`) **có khoảng ở giao** với khoảng ở của gói sinh viên chọn.

Hệ quả:

- Giường đang có người ở nhưng kỳ ở của họ kết thúc trước `stayStart` → **đặt được** cho kỳ mới. Ai đặt trước thì được, kể cả chính người đang ở.
- `bed.status` chỉ còn phản ánh **tình trạng hôm nay** (đang trống, có người, bảo trì) để hiển thị và vận hành. Việc đặt chỗ dựa vào khoảng ở của các đơn. Job hằng ngày cập nhật `bed.status` khi kỳ ở bắt đầu/kết thúc.
- Khi đặt: **khóa dòng giường** (`findByIdForUpdate`) rồi kiểm tra lại điều kiện 2 trong cùng transaction để không có hai đơn giữ trùng một giường cho cùng thời gian.
- Danh sách giường cho sinh viên chọn được lọc theo khoảng ở của gói đang chọn. Đổi gói thì danh sách tính lại.

### 2.5. Sinh viên đang ở muốn ở tiếp

Không có màn hay nút gia hạn riêng. Sinh viên đăng ký mới như mọi người, với các điều kiện:

| # | Điều kiện | Nếu sai |
|---|---|---|
| R1 | Khoảng ở mới **không giao** với khoảng ở của bất kỳ đơn hiệu lực nào của chính sinh viên (tức kỳ hiện tại kết thúc trước `stayStart` của đợt mới) | "Thời gian ở hiện tại của bạn chưa kết thúc trước kỳ mới" |
| R2 | Nhóm năm (tính theo năm học của đợt) được bật và còn chỉ tiêu | lý do theo mục 2.3 / "Nhóm năm X đã hết chỉ tiêu" |
| R3 | Không còn công nợ; chưa có đơn khác trong đợt này | lý do tương ứng |

- Điều kiện chặn cũ "đã có đăng ký đang hoạt động" được **thay bằng R1**: chỉ chặn khi khoảng ở chồng nhau, không chặn chỉ vì đang ở.
- Sinh viên được chọn **bất kỳ giường trống cho kỳ mới**, kể cả giường đang ở nếu chưa ai đặt.
- **Đặt lại đúng giường đang ở và hai kỳ nối liền** (kỳ cũ hết ngay trước `stayStart`): biên bản nhận phòng của đơn mới được tự hoàn tất, sinh viên không phải dọn ra/vào. Hồ sơ lưu trú nối tiếp khi tới `stayStart`.
- **Đặt giường khác:** nhận phòng giường mới trong khung nhận phòng như sinh viên mới. Kỳ cũ kết thúc theo ngày của nó; trả phòng giường cũ theo luồng trả phòng hiện có.

---

## 3. Cấu hình đợt

### 3.1. Các trường

| Nhóm | Trường | Bắt buộc | Ghi chú |
|---|---|---|---|
| Thông tin chung | `name` | ✔ | 1–255 ký tự, không trùng với đợt chưa hủy cùng năm học |
| | `description`, `checkInInstructions` | | tối đa 2000 ký tự |
| Đăng ký | `registrationStart`, `registrationEnd` | ✔ | ngày giờ, giờ VN (`+07:00`) |
| Nhận phòng | `checkInStart`, `checkInEnd` | ✔ | ngày giờ |
| Lưu trú | `stayStart`, `stayEnd` | ✔ | theo ngày |
| | `academicYear` | — | tự suy ra từ `stayStart`, chỉ đọc |
| Gói | `allowSixMonths`, `allowOneYear` | ✔ (≥ 1) | ngày kết thúc từng gói tự tính, hiển thị chỉ đọc |
| Phạm vi | `scopeType`, `selectedBuildingIds` | ✔ | toàn KTX / chọn tòa |
| Chỉ tiêu theo năm | `yearQuotas[]` | ✔ | `{ yearGroup, enabled, quota }`, `yearGroup` ∈ `YEAR_1..YEAR_4`, `YEAR_5_PLUS` |
| | `totalQuota` | — | tự tính = tổng các nhóm bật, chỉ đọc |

### 3.2. Quy tắc hợp lệ khi lưu

**Thời gian** (thứ tự bắt buộc):

```
registrationStart < registrationEnd ≤ checkInStart < checkInEnd ≤ stayStart < stayEnd
```

| Mã | Quy tắc | Lý do |
|---|---|---|
| T1 | `registrationStart < registrationEnd`; khi tạo mới `registrationEnd` > hiện tại | khung đăng ký hợp lệ |
| T2 | `registrationEnd ≤ checkInStart < checkInEnd` | nhận phòng sau khi đăng ký xong |
| T3 | Khoảng cách `registrationEnd` → `checkInStart` ≥ thời hạn thanh toán (24h) | đơn đặt phút cuối đã thanh toán hoặc hết hạn trước khi mở nhận phòng |
| T4 | Ngày cuối nhận phòng ≤ `stayStart` | lưu trú bắt đầu sau khung nhận phòng |
| T5 | `stayStart < stayEnd`; `stayEnd` ≤ ngày cuối năm học của `academicYear` | một đợt phục vụ một năm học |
| T6 | Bật ít nhất một gói; `6months` cần khoảng lưu trú ≥ 6 tháng; `1year` cần ≥ 12 tháng − 7 ngày | không bán gói dài hơn thời gian ở |

**Chỉ tiêu, phạm vi, chồng đợt:**

| Mã | Quy tắc |
|---|---|
| Q1 | Bật ít nhất một nhóm năm; mỗi nhóm xuất hiện tối đa một lần |
| Q2 | Nhóm bật: `quota` nguyên từ 1 đến 9999 |
| Q3 | `totalQuota` ≤ **sức chứa cho kỳ** (mục 3.3) |
| S1 | `ALL_BUILDINGS`: không gửi danh sách tòa |
| S2 | `SELECTED_BUILDINGS`: ≥ 1 tòa, không trùng, tồn tại và `ACTIVE` |
| O1 | Khung **đăng ký** không giao với đợt chưa hủy nào khác (trang sinh viên chỉ hiển thị một đợt) |
| O2 | Khoảng **lưu trú** không giao với đợt chưa hủy khác **có phạm vi tòa giao nhau** |

### 3.3. Sức chứa cho kỳ (Q3)

```
giườngDùngĐược = giường trong phạm vi, tòa ACTIVE, phòng ≠ MAINTENANCE, giường ≠ MAINTENANCE
sứcChứa       = giườngDùngĐược − giường có lưu trú/đơn hiệu lực giao [stayStart, stayEnd]
```

- Giường của sinh viên có kỳ ở kết thúc trước `stayStart` **được tính vào sức chứa** (đúng theo mục 2.4).
- Sửa luôn `BedRepository.countUsableBeds*` đang **chưa loại giường `MAINTENANCE`**, và chuyển sang tính theo khoảng ở.
- Form hiển thị sức chứa, trong đó **đang có người nhưng hết kỳ trước `stayStart`: N giường**, và thanh "Tổng chỉ tiêu / sức chứa".

### 3.4. Được sửa gì theo trạng thái đợt

| Trường | Sắp mở | Đang mở | Đã đóng | Đã hủy |
|---|---|---|---|---|
| Tên, mô tả, hướng dẫn nhận phòng | ✔ | ✔ | ✔ | ✘ |
| `registrationStart`, phạm vi, gói, `stayStart`, `stayEnd` | ✔ | ✘ | ✘ | ✘ |
| `registrationEnd` | ✔ | chỉ gia hạn, vẫn thỏa T2, T3, O1 | ✘ | ✘ |
| `checkInStart` | ✔ | ✘ | ✘ | ✘ |
| `checkInEnd` | ✔ | chỉ gia hạn, vẫn thỏa T4 | chỉ gia hạn, vẫn thỏa T4 | ✘ |
| Chỉ tiêu nhóm | ✔ | tăng, hoặc giảm nhưng không thấp hơn số đơn đang chiếm của nhóm; vẫn thỏa Q3 | ✘ | ✘ |
| Bật / tắt nhóm | ✔ | bật thêm được; tắt chỉ khi nhóm chưa có đơn | ✘ | ✘ |

Mọi lần sửa gửi `version` và ghi audit trước/sau.

### 3.5. Mã lỗi

Server trả `{ code, message }`; FE dịch theo `registrationCampaign.errors.<code>`:

`CAMPAIGN_NAME_INVALID`, `CAMPAIGN_NAME_DUPLICATED`, `REGISTRATION_WINDOW_INVALID`, `CHECKIN_BEFORE_REGISTRATION_END`, `CHECKIN_WINDOW_INVALID`, `PAYMENT_GAP_TOO_SHORT`, `CHECKIN_AFTER_STAY_START`, `STAY_PERIOD_INVALID`, `STAY_EXCEEDS_ACADEMIC_YEAR`, `NO_PACKAGE_ENABLED`, `PACKAGE_NOT_FIT`, `NO_YEAR_GROUP_ENABLED`, `YEAR_GROUP_DUPLICATED`, `GROUP_QUOTA_INVALID`, `QUOTA_EXCEEDS_CAPACITY`, `SCOPE_INVALID`, `REGISTRATION_WINDOW_OVERLAP`, `STAY_PERIOD_OVERLAP`, `FIELD_LOCKED_BY_STATUS`, `QUOTA_BELOW_REGISTERED`, `GROUP_HAS_REGISTRATIONS`, `VERSION_CONFLICT`.

Mã lỗi khi sinh viên đăng ký: `ACADEMIC_INFO_MISSING`, `COURSE_FINISHED`, `YEAR_GROUP_NOT_OPEN`, `YEAR_GROUP_FULL`, `STAY_OVERLAPS_CURRENT`, `OUTSTANDING_DEBT`, `ALREADY_REGISTERED_IN_CAMPAIGN`, `BED_NOT_AVAILABLE_FOR_PERIOD`, `BED_OUT_OF_SCOPE`, `CAMPAIGN_NOT_OPEN`.

### 3.6. Form (FE)

1. **Thông tin chung:** tên, mô tả, hướng dẫn nhận phòng.
2. **Thời gian:** ba khung đăng ký / nhận phòng / lưu trú, kèm **dòng thời gian trực quan** 3 khối nối tiếp, báo đỏ chỗ sai thứ tự. Hiện *Năm học áp dụng: 2025-2026*.
3. **Gói:** chọn 6 tháng / 1 năm; hiện ngày kết thúc của từng gói; gói không vừa khoảng lưu trú bị khóa kèm lý do.
4. **Phạm vi & sức chứa:** toàn KTX / chọn tòa; sức chứa cho kỳ.
5. **Chỉ tiêu theo năm:** bảng 5 dòng (bật/tắt · nhóm kèm khóa tương ứng, ví dụ *Năm 2 – khóa 2024-2025* · chỉ tiêu · đã đăng ký), dòng tổng và thanh "Tổng / sức chứa".

Kiểm tra ngay trên form T1–T6, Q1–Q2, S1–S2. Q3, O1–O2 gọi `POST /management/registration-campaigns/validate` khi đổi thời gian, phạm vi hoặc chỉ tiêu. Trường bị khóa theo trạng thái hiển thị chỉ đọc kèm lý do.

### 3.7. Ví dụ hợp lệ

```
Tên: Đăng ký KTX năm học 2025-2026
Đăng ký:     01/07/2025 08:00 → 31/07/2025 17:00
Nhận phòng:  20/08/2025 08:00 → 31/08/2025 17:00
Lưu trú:     01/09/2025 → 31/08/2026          (năm học 2025-2026)
Gói: 6 tháng (đến 28/02/2026) ✔ | 1 năm (đến 31/08/2026) ✔
Phạm vi: Tòa A, B — sức chứa 820 (trong đó 310 giường đang có người, hết kỳ trước 01/09/2025)
Chỉ tiêu: Năm 1 = 400 | Năm 2 = 200 | Năm 3 = 120 | Năm 4 = 80 | Năm 5+ tắt → Tổng 800 ≤ 820 ✔
```

---

## 4. Luồng sau cập nhật

### 4.1. Sinh viên đăng ký (chung cho sinh viên mới và đang ở)

```
Mở trang Đăng ký KTX → POST /student/registration-campaigns/current
  trả về: đợt, năm học SV (theo đợt), nhóm năm, chỉ tiêu còn lại của nhóm,
          eligibility = ALLOWED | BLOCKED(+ mã lý do), kỳ ở hiện tại của SV (nếu có)

ALLOWED → chọn gói → danh sách tòa/tầng/phòng/giường TRỐNG cho khoảng ở của gói (trong phạm vi)
        → Đặt giường: server khóa đợt + khóa dòng giường, kiểm tra lại
          nhóm năm & chỉ tiêu nhóm, R1 (không chồng kỳ ở), công nợ, giường trống theo khoảng ở, phạm vi
        → đơn PENDING_PAYMENT (lưu audienceCode, gói, stayStart/stayEnd), hạn TT 24h
        → thanh toán → APPROVED → tạo biên bản nhận phòng
          (tự hoàn tất nếu là đúng giường đang ở và hai kỳ nối liền — mục 2.5)

BLOCKED → hiện lý do: chưa có thông tin khóa học / hết thời gian đào tạo / nhóm năm không mở /
          hết chỉ tiêu nhóm / kỳ ở hiện tại chưa kết thúc trước kỳ mới / còn công nợ /
          đã đăng ký trong đợt này / ngoài thời gian đăng ký
```

- Banner: "Bạn là sinh viên năm X – nhóm năm X còn Y/Z chỗ".
- Trạng thái đơn: `PENDING_PAYMENT → APPROVED → COMPLETED`, cùng `CANCELLED`, `EXPIRED`, `NO_SHOW` (mới). Bỏ `PAID`.

### 4.2. Nhận phòng

- `CheckInService.submit` chỉ cho phép trong `[checkInStart, checkInEnd]`; trước thì báo "Chưa tới thời gian nhận phòng".
- Hồ sơ lưu trú hiệu lực từ `stayStart` (cố định), không theo ngày nhận phòng.
- Quá `checkInEnd` chưa nhận phòng → đơn `NO_SHOW`, giải phóng khoảng ở của đơn (chính sách tiền: mục 8).

### 4.3. Job hằng ngày

| Thời điểm | Việc |
|---|---|
| `checkInEnd` | Đơn chưa nhận phòng → `NO_SHOW` |
| `stayEnd` của đơn − 7 ngày | Nhắc sinh viên chưa có đơn cho kỳ kế tiếp chuẩn bị trả phòng |
| `stayEnd` của đơn | Sinh viên không có đơn kỳ kế tiếp trên cùng giường → đánh dấu cần trả phòng (luồng trả phòng hiện có, đơn → `COMPLETED`) |
| `stayStart` của đơn | Kỳ ở bắt đầu: đơn kỳ trước của cùng sinh viên → `COMPLETED`; `bed.status` cập nhật theo đơn đang hiệu lực hôm nay |

Mọi job ghi audit với tác nhân `system` (kể cả job hết hạn thanh toán hiện có).

### 4.4. Quản lý

- Chi tiết đợt: tiến độ **đã đăng ký / chỉ tiêu theo từng năm**, số đơn của sinh viên đang ở / sinh viên mới, số chưa nhận phòng.
- Tab **Đơn đăng ký** (DataTable): lọc theo nhóm năm, trạng thái; xem sinh viên, giường, gói, khoảng ở, hạn thanh toán, ngày nhận phòng.
- Hủy đợt đã có đơn: hộp thoại nêu số đơn ảnh hưởng; đơn chờ thanh toán tự hủy; đơn đã thanh toán chuyển xử lý hoàn tiền.

---

## 5. Thay đổi dữ liệu và API

**Database** (script migration, ví dụ `registration_campaign_v2_schema.sql`; production chạy `ddl-auto=validate`):

- `registration_campaigns`: thêm `check_in_start`, `check_in_end` (chuyển từ nhóm lên đợt), `stay_start`, `stay_end` (DATE), `academic_year`, `allow_six_months`, `allow_one_year`; `total_quota` tính lại khi lưu.
- `registration_campaign_audiences`: `audience_code` ∈ `YEAR_1..YEAR_5_PLUS` (unique theo đợt), thêm `enabled`; bỏ khung thời gian và khung nhận phòng ở cấp nhóm.
- `registrations`: thêm `audience_code`, `stay_start`, `stay_end`, `checked_in_at`; index `(bed_id, stay_start, stay_end)` để kiểm tra giường trống theo khoảng ở; trạng thái thêm `NO_SHOW`; bỏ dùng `PAID`.
- Dữ liệu cũ: đợt cũ giữ nhóm `ALL`; đơn cũ có `stay_start` = ngày nhận phòng thực tế (hoặc `check_in_start` nếu chưa nhận), `stay_end` = `stay_start` + số tháng gói − 1 ngày.

**Server:**

- `StudentAcademicYearResolver` (tính năm học, nhóm năm, lý do chặn) + unit test.
- `RegistrationCampaignService`: quy tắc 3.2, khóa trường 3.4, mã lỗi 3.5; API `validate` và `capacity`; response trả `academicYear`, ngày kết thúc từng gói, tiến độ theo nhóm.
- `StudentRegistrationCampaignService.current()`: trả `eligibility`, nhóm năm, chỉ tiêu còn lại, kỳ ở hiện tại.
- API giường trống cho kỳ: `POST /student/registration-campaigns/available-beds` (theo đợt + gói, lọc tòa/tầng/phòng).
- `RegistrationService.create`: theo 4.1; thay điều kiện "đã có đăng ký đang hoạt động" bằng R1; khóa dòng giường; kiểm tra giường trống theo khoảng ở; gỡ `approve/reject`, `PAID`; định dạng hạn thanh toán `dd/MM/yyyy HH:mm`.
- `CheckInService`: kiểm tra khung nhận phòng, ghi `checked_in_at`, tự hoàn tất biên bản khi đặt lại đúng giường và hai kỳ nối liền.
- Job hằng ngày theo 4.3.
- Sửa `BedRepository.countUsableBeds*` (loại giường `MAINTENANCE`, tính theo khoảng ở).

**FE:**

- Form đợt theo 3.6; chi tiết đợt và tab đơn theo 4.4; chuyển 2 bảng thủ công sang `DataTable`, đổi `window.confirm` sang `ConfirmDialog`.
- Trang Đăng ký KTX: trạng thái ALLOWED / BLOCKED kèm lý do; banner năm học + chỉ tiêu còn lại; chọn gói trước rồi mới chọn giường trống theo khoảng ở; hiện kỳ ở hiện tại cho sinh viên đang ở.
- Nhận phòng: hiện khung nhận phòng, chặn trước giờ mở.
- i18n vi/en cho nhóm năm, lý do chặn, mã lỗi; cập nhật mẫu `systemText` của thông báo đăng ký.
- Viết lại `FE_REGISTRATION_CAMPAIGN_INTEGRATION.md`.

---

## 6. Thứ tự triển khai và ước lượng

| Giai đoạn | Nội dung | Ước lượng |
|---|---|---|
| 1 | Migration + cấu hình đợt mới (3 khoảng thời gian, gói, chỉ tiêu theo năm, quy tắc, mã lỗi, `validate`/`capacity`), gỡ duyệt/`PAID` | 2,5 ngày |
| 2 | Tính năm học + đăng ký theo nhóm năm; giường trống theo khoảng ở; khóa dòng giường; R1; chặn đợt chồng | 2,5 ngày |
| 3 | Khung nhận phòng, `NO_SHOW`, job hằng ngày, tự hoàn tất nhận phòng khi đặt lại đúng giường | 1,5 ngày |
| 4 | FE: form đợt, chi tiết + tab đơn, trang sinh viên, nhận phòng | 2,5 ngày |
| 5 | Dọn dẹp H11–H12, tài liệu, test | 1 ngày |

**Test bắt buộc:**

- Unit: tính năm học (`course` hợp lệ/thiếu/sai định dạng, dự phòng `enrollmentDate`, quá `coursePeriod`, năm 5+); toàn bộ quy tắc T1–T6, Q1–Q3, S1–S2, O1–O2.
- Service:
  - Hết chỉ tiêu từng nhóm; hai sinh viên cùng đặt chỗ cuối; hai sinh viên cùng đặt một giường.
  - Giường đang có người, hết kỳ trước `stayStart` → đặt được; giường có kỳ ở giao → không đặt được.
  - Sinh viên đang ở: đăng ký được khi kỳ cũ kết thúc trước kỳ mới, bị chặn khi chồng kỳ.
  - Nhận phòng trước/sau khung; `NO_SHOW`; đặt lại đúng giường đang ở thì tự hoàn tất nhận phòng.
- Thủ công đầu–cuối: sinh viên năm 1 mới; sinh viên năm 3 đang ở đặt lại đúng giường; sinh viên đang ở đặt giường khác; sinh viên mới đặt giường đang có người sắp hết kỳ.

---

## 7. Giả định đang dùng (đổi được nếu khác ý)

1. Năm học bắt đầu 01/09 (cấu hình ở server).
2. Có nhóm `YEAR_5_PLUS`; đợt nào không nhận thì tắt nhóm đó.
3. Năm bắt đầu học lấy theo `course`, nếu thiếu thì theo `enrollmentDate`.
4. Sinh viên đang ở **không được ưu tiên**: cạnh tranh chỉ tiêu nhóm năm và giường như mọi sinh viên.
5. Cấm trùng khung đăng ký giữa các đợt; cấm trùng khoảng lưu trú khi phạm vi tòa giao nhau.
6. Hồ sơ lưu trú hiệu lực từ `stayStart` (cố định), không theo ngày nhận phòng.

## 8. Còn cần chốt

1. **Không đến nhận phòng (`NO_SHOW`):** quá `checkInEnd` thu hồi ngay hay cho ân hạn vài ngày? Tiền đã đóng có hoàn không, hoàn bao nhiêu?
2. **Khoảng trống giữa hai kỳ** (ví dụ gói 6 tháng hết 28/02, kỳ mới từ 01/09): sinh viên đang ở có được ở lại trong khoảng trống không, hay phải trả phòng theo hạn kỳ cũ?
