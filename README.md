<div align="center">

<img src=".github/assets/sdms-logo.png" alt="SDMS logo" width="120" />

# Smart Dormitory Management System

### Hệ thống quản lý ký túc xá thông minh — Ứng dụng Web

Trung tâm điều hành ký túc xá dành cho Ban quản lý, nhân viên — và cổng thông tin trực tuyến cho sinh viên.

<p>
  <img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/i18n-VI_%7C_EN-0d1e4c?style=for-the-badge" alt="i18n VI | EN" />
</p>

[Giới thiệu](#gioi-thieu) · [Điểm nổi bật](#diem-noi-bat) · [Chức năng](#chuc-nang) · [Kiến trúc](#kien-truc) · [Hệ sinh thái](#he-sinh-thai) · [Công nghệ](#cong-nghe)

</div>

---

<a id="gioi-thieu"></a>

## Giới thiệu

**SDMS – Smart Dormitory Management System** là hệ thống quản lý ký túc xá thông minh, số hóa toàn bộ vòng đời lưu trú của sinh viên: từ **đăng ký, xếp phòng, nhận phòng, đóng tiền, theo dõi điện nước** cho đến **chuyển phòng, trả phòng và hoàn tiền**. Hệ thống kết hợp **thiết bị IoT** đo điện nước tại từng phòng và **trí tuệ nhân tạo** để tự động hóa vận hành, phát hiện sớm sự cố và hỗ trợ sinh viên 24/7.

Repository này là **ứng dụng web** của SDMS, gồm hai phân hệ trên cùng một nền tảng:

- **Trang quản trị** — nơi Ban quản lý và nhân viên điều hành toàn bộ hoạt động ký túc xá.
- **Cổng thông tin sinh viên** — nơi sinh viên tự phục vụ mọi thủ tục lưu trú, không cần đến văn phòng.

<a id="diem-noi-bat"></a>

## Điểm nổi bật

<table>
<tr>
<td width="50%" valign="top">

**Điều hành tập trung**<br/>
Sinh viên, phòng ở, tài chính, điện nước và sự cố trên một bảng điều khiển duy nhất.

</td>
<td width="50%" valign="top">

**Cập nhật thời gian thực**<br/>
Thông báo, cảnh báo IoT và tin nhắn hỗ trợ hiển thị ngay, không cần tải lại trang.

</td>
</tr>
<tr>
<td width="50%" valign="top">

**Phân quyền chi tiết**<br/>
Mỗi vai trò chỉ thấy và thao tác đúng những chức năng được cấp.

</td>
<td width="50%" valign="top">

**Trải nghiệm hiện đại**<br/>
Giao diện sáng/tối, song ngữ Việt–Anh, hiển thị tốt trên mọi kích thước màn hình.

</td>
</tr>
</table>

<a id="doi-tuong"></a>

## Đối tượng sử dụng

| Vai trò | Công việc chính trên hệ thống |
|---|---|
| **Ban quản lý (BQL)** | Điều hành ký túc xá, mở đợt đăng ký, duyệt hồ sơ, cấu hình giá, theo dõi doanh thu và báo cáo |
| **Nhân viên** | Xử lý yêu cầu sửa chữa, kiểm tra phòng, xác minh sự cố IoT, hỗ trợ sinh viên |
| **Sinh viên** | Đăng ký ở, đóng tiền, theo dõi điện nước, gửi yêu cầu, trò chuyện với nhân viên và trợ lý AI |

<a id="chuc-nang"></a>

## Chức năng chính

### Phân hệ quản trị (BQL & nhân viên)

| Nhóm chức năng | Mô tả |
|---|---|
| **Tổng quan** | Bảng điều khiển: số sinh viên, tỷ lệ lấp đầy, doanh thu, sự cố đang chờ; biểu đồ điện nước theo ngày, tuần, tháng, năm |
| **Sinh viên & nhân sự** | Hồ sơ sinh viên, hồ sơ lưu trú; quản lý nhân viên theo vai trò và phòng ban |
| **Phân quyền** | Cấp quyền chi tiết theo từng chức năng, lưu nhật ký mọi thay đổi quyền |
| **Đăng ký ký túc xá** | Mở đợt đăng ký theo đối tượng, tòa nhà, chỉ tiêu; xét duyệt đơn; nhắc hạn tự động |
| **Cơ sở vật chất** | Tòa nhà, tầng, phòng, giường, sơ đồ chỗ trống; tài sản và lịch sử bảo trì; nhập dữ liệu từ Excel |
| **Lưu trú** | Nhận phòng kèm kiểm tra tài sản; duyệt chuyển phòng, trả phòng; tất toán; hợp đồng và nội quy |
| **Tài chính** | Hóa đơn, thanh toán, công nợ, hoàn tiền; đối soát giao dịch chuyển khoản ngân hàng |
| **Điện nước** | Biểu giá theo thời kỳ; lịch chốt chỉ số; trạng thái chốt từng phòng; phát hành hóa đơn; báo cáo tiêu thụ |
| **IoT & sự cố** | Theo dõi thiết bị đo tại phòng; tiếp nhận cảnh báo bất thường; phân công và xử lý sự cố |
| **Trí tuệ nhân tạo** | Trợ lý AI; quản lý tài liệu nội quy; quản lý và huấn luyện lại mô hình phát hiện bất thường |
| **Hỗ trợ** | Tiếp nhận yêu cầu sửa chữa; trò chuyện trực tiếp với sinh viên |
| **Báo cáo & giám sát** | Báo cáo tổng hợp, xuất Excel; nhật ký kiểm toán; giám sát tình trạng hệ thống |

### Cổng thông tin sinh viên

| Nhóm chức năng | Mô tả |
|---|---|
| **Trang chủ** | Tổng quan phòng ở, hóa đơn cần đóng và thông báo mới |
| **Đăng ký ký túc xá** | Chọn đợt, chọn phòng, giữ chỗ và thanh toán phí bằng mã QR |
| **Hóa đơn & công nợ** | Xem chi tiết hóa đơn, thanh toán và lịch sử giao dịch |
| **Điện nước** | Theo dõi mức tiêu thụ của phòng theo thời gian |
| **Yêu cầu** | Sửa chữa, chuyển phòng, trả phòng và theo dõi tiến độ xử lý |
| **Hỗ trợ** | Trò chuyện trực tiếp với nhân viên ký túc xá |
| **Trợ lý AI** | Hỏi đáp nội quy và thông tin cá nhân bằng ngôn ngữ tự nhiên |
| **Thông báo** | Thông báo thời gian thực và thông báo đẩy trên trình duyệt |
| **Hồ sơ cá nhân** | Cập nhật thông tin, ảnh đại diện, đổi mật khẩu |

<a id="kien-truc"></a>

## Kiến trúc tổng thể

Ứng dụng Web nằm trong hệ sinh thái SDMS như sau *(khối tô đậm là repository này)*:

```mermaid
flowchart LR
    SV([Sinh viên])
    QL([BQL / Nhân viên])
    WEB[Ứng dụng Web]
    MOB[Ứng dụng Di động]
    SRV[Máy chủ nghiệp vụ]
    IOT[Dịch vụ IoT]
    AI[Dịch vụ AI]
    DEV[Thiết bị đo tại phòng]

    QL --> WEB
    SV --> WEB
    SV --> MOB
    WEB --> SRV
    MOB --> SRV
    DEV --> SRV
    SRV <--> IOT
    IOT --> AI
    SRV --> AI

    classDef current fill:#0d1e4c,stroke:#0d1e4c,color:#ffffff,font-weight:bold
    classDef other fill:#eef2fb,stroke:#9aa8c7,color:#0d1e4c
    class WEB,MOB,SRV,IOT,AI,DEV other
    class WEB current
```

<a id="he-sinh-thai"></a>

## Hệ sinh thái SDMS

| Thành phần | Repository | Vai trò |
|---|---|---|
| **Ứng dụng Web** | **smart-dormitory-management-system** *(repository này)* | Trang quản trị cho BQL, nhân viên và cổng thông tin sinh viên |
| Máy chủ nghiệp vụ | [smart-dormitory-management-system-server](https://github.com/Nhan2kk/smart-dormitory-management-system-server) | Xử lý nghiệp vụ, phân quyền và dữ liệu trung tâm |
| Ứng dụng Di động | [smart-dormitory-management-system-mobile](https://github.com/Nhan2kk/smart-dormitory-management-system-mobile) | Ứng dụng dành cho sinh viên trên Android, iOS |
| Dịch vụ IoT | [smart-dormitory-management-system-iot](https://github.com/Nhan2kk/smart-dormitory-management-system-iot) | Thiết bị đo tại phòng, xử lý số liệu và đánh giá rủi ro điện nước |
| Dịch vụ AI | [smart-dormitory-management-system-ai](https://github.com/Nhan2kk/smart-dormitory-management-system-ai) | Trợ lý nội quy, tra cứu theo quyền và phát hiện bất thường |

<a id="cong-nghe"></a>

## Công nghệ sử dụng

| Hạng mục | Công nghệ |
|---|---|
| Ngôn ngữ | TypeScript |
| Framework giao diện | React · React Router |
| Đóng gói & phát triển | Vite |
| Giao diện | Tailwind CSS · Lucide Icons |
| Biểu đồ | Recharts |
| Đa ngôn ngữ | i18next (Tiếng Việt · English) |
| Thời gian thực | WebSocket · STOMP |
| Chất lượng mã nguồn | ESLint · Prettier |

---

<div align="center">

<img src=".github/assets/sdms-logo.png" alt="SDMS" width="40" />

**Smart Dormitory Management System**<br/>
<sub>Khóa luận tốt nghiệp · Hệ thống quản lý ký túc xá thông minh · 2026</sub>

</div>
