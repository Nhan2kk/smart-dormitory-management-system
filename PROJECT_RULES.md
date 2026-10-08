# Quy chuẩn phát triển Smart Dormitory Management System

Tài liệu này là nguồn quy ước chung cho toàn bộ đồ án. Mọi màn hình và module mới phải tuân theo các nguyên tắc dưới đây để không phải sửa lại kiến trúc, màu sắc hoặc đa ngôn ngữ về sau.

## 1. Công nghệ và tổ chức mã nguồn

- Giao diện được xây dựng bằng React và TypeScript.
- Mỗi nghiệp vụ nằm trong `src/features/<feature>` và được tách theo trách nhiệm thành `api`, `components`, `hooks`, `pages`, `validation` và file export `index.ts` khi có thành phần tương ứng.
- `pages` chỉ chứa màn hình chính và logic điều phối của feature. Popup, modal, form, bảng hoặc khối giao diện con của riêng feature phải đặt trong `src/features/<feature>/components` rồi import vào page; không khai báo trực tiếp các component này trong file page.
- `components` bên trong feature chỉ dành cho thành phần được dùng trong feature đó. Thành phần được tái sử dụng ở nhiều feature phải chuyển lên `src/common/components`.
- Component dùng lại trong toàn hệ thống phải đặt tại `src/common/components`. Ví dụ: sidebar, bảng, phân trang, modal, nút và trung tâm thông báo.
- Toàn bộ type dùng chung hoặc type nghiệp vụ phải được khai báo trong `src/common/types`, sau đó export qua `src/common/types/index.ts`. Không khai báo type dùng chung rải rác trong component.
- Dữ liệu mẫu đặt tại `src/mocks`. Khi chưa có API, màn hình phải có mock data đủ để kiểm tra luồng chuẩn của sinh viên.
- Thư mục chưa có mã nguồn phải có `README.md`, file mẫu phù hợp hoặc `.gitkeep` để được lưu trên GitHub.
- Tên file, component, hook và biến phải rõ nghĩa; không để logic nghiệp vụ lớn trực tiếp trong component trình bày.

## 2. Route và điều hướng

- Mọi đường dẫn tuyệt đối được khai báo tập trung trong `src/app/router/route.constants.ts`.
- Cấu hình route nằm tại `src/app/router/routes.ts`; cấu hình menu nằm tại `src/app/router/navigation.config.ts`.
- Component không được viết trực tiếp chuỗi đường dẫn. Luôn dùng `ROUTE_PATHS` để điều hướng và tạo liên kết.
- Dashboard phải điều hướng được sang trang sinh viên và các module liên quan.
- Khi thêm module mới, cập nhật theo thứ tự: route constant, route component, navigation config và bản dịch nhãn menu.
- Route chưa hoàn thiện dùng trang `ComingSoonPage`; route không tồn tại dùng `NotFoundPage`.

## 3. Layout và kích thước

- Toàn ứng dụng dùng viewport cố định: `html`, `body` và `#root` có chiều cao `100%` và không cuộn toàn trang.
- Một màn hình desktop phải ưu tiên hiển thị nội dung chính trong một viewport. Chỉ vùng dữ liệu dài như bảng, danh sách hoặc nội dung mobile được cuộn nội bộ.
- Header và sidebar không cuộn theo nội dung trang.
- Mọi flex/grid chứa vùng cuộn phải có `min-height: 0` để không làm vỡ viewport.
- Padding ngoài của giao diện tối đa `20px`. Ưu tiên khoảng cách theo hệ 4px: `4`, `8`, `12`, `16`, `20`.
- Tiêu đề chính của trang là `22px`; không sử dụng eyebrow, dòng nhãn viết hoa phía trên tiêu đề hoặc subtitle/dòng mô tả nhỏ ngay bên dưới tiêu đề. Nếu nội dung hướng dẫn nghiệp vụ thật sự cần thiết, đặt nội dung đó trong card hoặc vùng nội dung phù hợp thay vì đặt trong header trang.
- Card dùng bo góc vừa phải, border nhẹ và màu nền semantic. Không dùng khoảng trắng quá lớn làm giao diện loãng.
- Bảng dữ liệu phải có header rõ ràng, vùng thân bảng cuộn nội bộ khi cần và thanh phân trang ở phía dưới bên phải.
- Mọi bảng dùng chung component `Pagination`: cụm nút điều hướng và bộ chọn số dòng nằm bên trái, thông tin phạm vi đang hiển thị nằm bên phải. Bộ chọn số dòng bắt buộc hỗ trợ `10`, `20`, `50`, `100`, `200` và `500` dòng mỗi trang.
- Giao diện phải responsive. Trên màn hình nhỏ, sidebar chuyển thành drawer; nội dung dài được cuộn trong vùng main thay vì cuộn `body`.

## 4. Sidebar dùng chung

- Chỉ sử dụng một `Sidebar` trong `src/common/components/Sidebar` cho toàn hệ thống.
- Sidebar hỗ trợ trạng thái mở rộng, thu gọn và mobile drawer; trạng thái thu gọn được lưu để giữ nguyên sau khi tải lại trang.
- Nút đóng/mở là nút tròn nổi trên cạnh phải phía trên của sidebar, dùng màu đặc và icon mũi tên trái/phải.
- Khi mở, phần đầu hiển thị logo và tiêu đề “Hệ thống quản lý KTX DN”. Khi thu gọn chỉ hiển thị logo.
- Logo có icon màu trắng; có thể đổi màu nền bằng biến màu.
- Menu active phải dễ nhận biết nhưng không lạm dụng màu. Nhãn menu lấy từ i18n, không viết cứng.
- Các nhóm menu cha hoạt động theo dạng accordion, tại một thời điểm chỉ mở một nhóm. Khi sidebar thu gọn, nút cha không điều hướng mà mở flyout tương tác để người dùng chọn menu con. Tất cả nhãn điều hướng, bao gồm item cấp một, menu cha, submenu và flyout, dùng `font-medium`.
- Khu vực tài khoản cuối sidebar phải gọn; menu tài khoản hiển thị thao tác đăng xuất trong popover riêng, không dùng một khối cảnh báo lớn.

## 5. Hệ thống màu

- Toàn hệ thống chỉ dùng 20 màu nền tảng được khai báo tại `src/assets/styles/tokens.css`, bao gồm bộ màu được duyệt, trắng, đen và các màu hỗ trợ.
- Tailwind CSS là công cụ styling chính cho layout, spacing, responsive, typography, trạng thái và màu sắc. Không tạo CSS riêng khi Tailwind đã có utility tương ứng.
- Hệ màu được đăng ký bằng `@theme inline` của Tailwind v4. Component dùng các class semantic như `bg-surface`, `bg-surface-muted`, `text-app`, `text-app-muted`, `border-app-border`, `bg-primary`, `text-on-primary`, `text-success`, `text-warning` và `text-danger`.
- Chỉ dùng CSS class riêng cho pattern phức hợp được tái sử dụng hoặc trường hợp thư viện bên thứ ba không nhận class Tailwind.
- Không viết mã HEX/RGB trực tiếp trong component hoặc page.
- `src/assets/styles/tokens.css` là nơi duy nhất được phép khai báo giá trị màu gốc. JSX/TSX và các stylesheet khác không được viết mã màu trực tiếp, không dùng màu mặc định như `red-*`, `blue-*`, không dùng arbitrary color như `bg-[...]` và không truyền `var(--color-*)` qua inline style hoặc prop màu.
- Component luôn dùng utility màu semantic do Tailwind đăng ký như `bg-primary`, `text-danger`, `border-app-border`, `fill-success` và `stroke-accent`. Với thư viện bên thứ ba, ưu tiên `className` semantic hoặc custom renderer dùng utility Tailwind.
- Không sử dụng `linear-gradient`, `radial-gradient` hoặc gradient dưới bất kỳ hình thức nào.
- Hạn chế số màu xuất hiện đồng thời trên một màn hình. Dùng navy làm màu chính; sky, violet và lavender tạo điểm nhấn; xanh lá, vàng và đỏ chỉ biểu đạt trạng thái. Hệ thống không sử dụng màu hồng.
- Giao diện phải hỗ trợ light/dark theme bằng cách đổi semantic token, không sửa component.
- Dark theme ưu tiên nền đen hoặc xám than trung tính cho canvas, surface, sidebar và topbar; navy chỉ dùng làm màu nhận diện hoặc điểm nhấn, không phủ xanh toàn bộ màn hình.
- Màu chữ và nền phải đủ tương phản; tránh giao diện quá nhạt hoặc chỉ có một sắc xanh.

## 6. Đa ngôn ngữ

- i18n thuộc tầng ứng dụng và đặt trong `src/app/i18n`.
- Mọi nội dung người dùng nhìn thấy phải có bản dịch tiếng Việt và tiếng Anh trong `locales/vi.ts` và `locales/en.ts`.
- Không viết cứng nhãn, thông báo, placeholder, trạng thái hoặc tiêu đề trong JSX.
- Khi thêm chức năng mới, tạo key cùng cấu trúc ở cả hai ngôn ngữ trước khi hoàn thiện giao diện.
- Việc đổi ngôn ngữ phải hoạt động toàn hệ thống mà không cần sửa component.
- Không hiển thị thẳng mã enum từ backend (ví dụ `ELECTRICITY_ABNORMAL_HIGH`, `WARNING`, `OPEN`). Mọi enum phải có nhãn dịch, ví dụ `iotIncidents.types.*`, `iotIncidents.severities.*`, `iotIncidents.statuses.*`.
- Câu do server, IoT hoặc AI sinh sẵn bằng tiếng Việt (tiêu đề/nội dung thông báo hệ thống, lý do cảnh báo, kết quả train model) phải đi qua `localizeSystemText` trong `src/common/utils/system-text.ts`. Thông báo hệ thống đã được dịch sẵn trong `NotificationProvider`.
- Khi backend thêm hoặc sửa mẫu câu, phải cập nhật mẫu tương ứng trong `system-text.ts` và key `systemText.*` ở cả hai ngôn ngữ; câu không khớp mẫu sẽ hiển thị nguyên văn.
- Định dạng ngày giờ và số theo ngôn ngữ đang chọn (`vi-VN` / `en-GB`), không viết cứng `'vi-VN'`.

## 7. Thông báo toàn hệ thống

- Thông báo phải có: mã định danh, tiêu đề, nội dung, ngày giờ gửi, trạng thái đã đọc và đường dẫn đích tùy chọn.
- Thời gian hiển thị dạng tương đối: dưới một giờ dùng “x phút trước”, trong cùng ngày dùng “x giờ trước”; thời gian cũ hơn hiển thị ngày phù hợp với ngôn ngữ.
- Khi thông báo có `targetPath`, nhấp vào sẽ đánh dấu đã đọc và chuyển đến trang liên quan.
- Thông báo hệ thống không có trang đích chỉ đánh dấu đã đọc, không điều hướng.
- Trung tâm thông báo là component/provider dùng chung, hỗ trợ số lượng chưa đọc và thao tác đọc tất cả.

## 8. Dashboard và trang dữ liệu

- Dashboard phải là màn hình tổng hợp gọn trong một viewport desktop: tiêu đề, hành động chính, thẻ chỉ số và vùng tổng quan vận hành.
- Chỉ số, biểu đồ, cảnh báo và lịch trên dashboard phải đọc từ mock data hoặc API, không viết trực tiếp dữ liệu trong JSX.
- Biểu đồ phải dùng thư viện biểu đồ của dự án, hỗ trợ responsive, animation, tooltip và phản hồi hover; không tự vẽ biểu đồ bằng SVG tĩnh.
- Chuỗi dữ liệu trên biểu đồ phải dùng màu semantic đủ tương phản và phân biệt rõ nhau; chú thích dùng màu chữ chính, còn tooltip phải hiển thị dấu màu trùng với từng chuỗi dữ liệu.
- Thẻ thống kê phải ngắn gọn và dùng component `StatCard` (mục 17); chi tiết dài chuyển sang trang nghiệp vụ tương ứng.
- Biểu đồ, cảnh báo và lịch phải co giãn theo phần chiều cao còn lại, không tạo thêm hàng làm cuộn toàn trang.
- Trang danh sách sinh viên có tìm kiếm, lọc trạng thái, lọc phòng, xem/thêm/sửa/xóa dữ liệu mẫu và phân trang.
- Khi thay đổi tìm kiếm hoặc bộ lọc, phân trang quay về trang đầu. Thanh tìm kiếm và bộ lọc theo mục 18.
- Các màn hình danh sách thuộc `Quản lý yêu cầu` và màn hình `Quản lý thông báo` không hiển thị hàng card thống kê phía trên bảng. Số lượng theo từng trạng thái phải được hiển thị trực tiếp trong lựa chọn của bộ lọc trạng thái, bao gồm cả tổng số ở lựa chọn `Tất cả`.

## 9. Chất lượng mã nguồn

- Trước khi bàn giao phải chạy `npm run format`, `npm run lint` và `npm run build`.
- Prettier là formatter thống nhất; bật format on save trong trình soạn thảo.
- Không commit lỗi TypeScript, ESLint hoặc chuỗi bản dịch bị thiếu.
- Component dùng chung phải có props type rõ ràng và export qua file `index.ts`.
- Thay đổi mới phải giữ tương thích với theme, i18n, responsive layout và cấu trúc route hiện có.

## 10. Quy chuẩn typography bắt buộc

- Cỡ chữ mặc định cho toàn bộ nội dung giao diện là `13px`.
- Tiêu đề chính của trang dùng cỡ chữ `22px` và độ đậm `font-semibold`.
- Header của màn hình nghiệp vụ chỉ hiển thị một tiêu đề chính; không thêm subtitle hoặc dòng mô tả nhỏ ngay bên dưới tiêu đề.
- Tiêu đề chính của tất cả modal và confirm dialog dùng cỡ chữ `18px` và độ đậm `font-semibold`.
- Tiêu đề phụ, tiêu đề card và tiêu đề từng nhóm thông tin dùng cỡ chữ `14px` và độ đậm `font-semibold`.
- Không tự ý sử dụng cỡ chữ khác bốn mức trên. Chỉ được thêm kích thước khác khi người dùng hoặc đặc tả giao diện yêu cầu rõ ràng cho trường hợp cụ thể.
- Giá trị mặc định `13px` phải được khai báo ở stylesheet gốc; component vẫn phải khai báo rõ `text-[13px]`, `text-sm` hoặc `text-[22px]` khi cần bảo đảm đúng cấp độ nội dung.

## 11. Quy chuẩn bảng dữ liệu và badge trạng thái

- Mọi bảng dữ liệu phải có cột `STT`. Tiêu đề của tất cả các cột phải căn giữa; dữ liệu của cột checkbox `STT`, `Trạng thái` và `Mức độ` cũng phải căn giữa.
- Mỗi ô trong bảng phải có đường viền phân cách nhẹ. Chỉ dùng màu semantic `border-app-border` với độ đậm thấp; không dùng viền đen, navy đậm hoặc màu trực tiếp.
- Header bảng dùng nền semantic nhạt và phải dễ phân biệt với phần thân. Khi hover một dòng, dùng màu xanh semantic rất nhạt như `bg-secondary/10`; màu hover phải nhẹ hơn nền header và không làm mất khả năng đọc của badge.
- Bảng phải hỗ trợ hover toàn dòng. Dòng đang được chọn có thể dùng `bg-secondary/20` để khác với trạng thái hover nhưng không được dùng màu quá đậm.
- Không ép các cột co lại khiến chữ, ngày tháng hoặc badge xuống dòng bất thường. Khi tổng chiều rộng cột vượt vùng hiển thị, đặt `min-width` phù hợp cho bảng và cho phép cuộn ngang nội bộ bằng `overflow-x-auto` hoặc `overflow-auto`.
- Với bảng dài, phần thân bảng phải cuộn nội bộ; header bảng hoặc phần tiêu đề/tổng số của danh sách phải dùng `sticky` khi cần để vẫn hiển thị trong lúc cuộn.
- Các bảng cùng cấu trúc nghiệp vụ phải dùng chung kích thước cột, ưu tiên `table-fixed` kết hợp `colgroup`. Cột thao tác phải có chiều rộng cố định và tuân theo mục 16.
- Badge biểu đạt `Trạng thái`, `Tình trạng` hoặc `Mức độ` phải dùng pattern chung `status-badge`: bo tròn hoàn toàn, chữ `font-normal`, không xuống dòng, padding dọc `4px` và padding ngang `12px`. Padding ngang phải lớn hơn gấp đôi padding dọc.
- Badge chỉ dùng màu semantic theo ý nghĩa: xanh lá cho thành công/đang hoạt động, vàng cho chờ xử lý/cảnh báo, đỏ cho từ chối/lỗi và màu trung tính cho trạng thái chưa xử lý hoặc ngừng hoạt động. Không sử dụng màu hồng cho badge hoặc bất kỳ thành phần giao diện nào.
- Ô trạng thái trong bảng phải khai báo `data-column="status"`; ô mức độ khai báo `data-column="priority"`; ô STT khai báo `data-column="index"` để nhận quy tắc căn chỉnh dùng chung.
- Không gộp nhiều trường dữ liệu quan trọng vào một cột nếu người dùng cần tìm kiếm, lọc hoặc đối chiếu riêng. Riêng bảng sinh viên, `Mã sinh viên`, `Sinh viên`, `Khoa` và `Khóa` phải là các cột độc lập.
- Trang danh sách sinh viên phải có các hành động `Thêm sinh viên`, `Import` và `Export`. Nhãn, thông báo và trạng thái của các hành động này phải có đầy đủ bản dịch Việt/Anh.

## 12. Checklist khi tạo màn hình mới

1. Tạo feature đúng cấu trúc và bổ sung mock data nếu API chưa có.
2. Khai báo type trong `src/common/types`.
3. Khai báo route bằng constants và thêm navigation nếu cần.
4. Thêm đầy đủ key tiếng Việt và tiếng Anh.
5. Chỉ sử dụng semantic color utilities từ Tailwind theme; không dùng màu trực tiếp, CSS variable trực tiếp trong JSX hoặc gradient.
6. Dùng tiêu đề `22px`, bỏ eyebrow và subtitle bên dưới tiêu đề, đồng thời giữ padding không quá `20px`.
7. Khóa cuộn toàn trang; thiết kế vùng cuộn nội bộ và pagination cho dữ liệu dài.
8. Với bảng dữ liệu, kiểm tra STT, căn giữa header, border ô, hover dòng, badge, sticky header và cuộn ngang khi thiếu không gian.
9. Tái sử dụng component trong `src/common/components` trước khi tạo component mới: `DataTable`, `createActionsColumn`/`RowActionMenu`, `StatCard`/`StatCardGrid`, `SearchToolbar`, `FloatingLayer`, `Dropdown`.
10. Không hiển thị mã enum thô; câu hệ thống từ backend đi qua `localizeSystemText`.
10a. Mọi lỗi gọi API và lỗi kiểm tra dữ liệu báo bằng toast `notify(..., 'error')`, không hiển thị khối lỗi trong giao diện (mục 19).
11. Kiểm tra giao diện ở sidebar mở, sidebar thu gọn, mobile, light theme và dark theme.
12. Mở menu/dropdown ở dòng cuối, cột cuối của bảng và trong modal để chắc chắn không bị cắt.
13. Chạy format, lint và build trước khi hoàn tất.

## 13. Component bảng dữ liệu dùng chung

- Bảng dữ liệu mới phải ưu tiên dùng `DataTable` trong `src/common/components/DataTable`; không khai báo lại phần cuộn ngang và phân trang trong từng page.
- `DataTable` mặc định hiển thị 20 dòng mỗi trang và hỗ trợ các mức `10`, `20`, `50`, `100`, `200`, `500`.
- Chiều rộng cột mặc định phụ thuộc nội dung. Khi nghiệp vụ cần ổn định bố cục, khai báo `width` hoặc `minWidth` trong cấu hình cột.
- Cột STT nhận diện bằng `dataColumn: 'index'` có chiều rộng mặc định 50px và không nhận phần chiều rộng chia thêm khi bảng giãn đầy vùng chứa. Bảng có thể khai báo `width` hoặc `minWidth` riêng khi nghiệp vụ cần.
- Bảng phải dùng `w-max min-w-full` và vùng chứa `overflow-auto`: không ép cột co nhỏ, tự cuộn ngang khi tổng chiều rộng vượt vùng hiển thị.
- Phân trang phía server truyền `currentPage`, `pageSize`, `totalItems` và các callback vào prop `pagination`; dữ liệu phía client có thể chỉ truyền `pagination={{}}`.
- Dòng đang chọn phải truyền qua `isRowSelected` để dùng màu selected chung; không tự gán màu gần giống màu nền hoặc màu hover.
- Bảng luôn giãn đầy vùng chứa: `minWidth` của bảng chỉ là ngưỡng tối thiểu (`max(100%, minWidth)`), không được làm bảng co nhỏ hơn vùng chứa.
- Mọi bảng danh sách khai báo `tableId` duy nhất dạng `<feature>.<tên-bảng>` để lưu bố cục cột (độ rộng, ghim, ẩn cột) theo từng tài khoản. Thao tác trên cột gồm sắp xếp, ghim trái/phải, đổi độ rộng, ẩn/hiện cột và khôi phục mặc định.
- Cột STT khai báo `dataColumn: 'index'`; cột thao tác khai báo `dataColumn: 'actions'` (nên dùng `createActionsColumn`). Hai cột này không có menu cột, không sắp xếp, không đổi độ rộng, không ẩn; cột thao tác mặc định ghim phải.
- Bảng có ô nhập liệu (bảng nháp trong form, bậc giá...) hoặc bảng rất nhỏ trong widget/modal dùng `columnTools={false}`.
- Dòng tổng cộng dùng prop `summaryRow` (theo `key` của cột), không tự thêm `<tfoot>`.
- Không dùng bảng HTML thủ công hoặc `ResponsiveTable` cho màn mới; `ResponsiveTable` chỉ còn ở màn đăng ký KTX.
- Menu ba chấm của cột `DataTable` dùng icon trong ô vuông nền semantic nhạt, nhãn màu chữ chính; mục được ghim hoặc đang hover/focus có nền `bg-secondary/20` và chữ/icon `text-primary`. Ngăn nhóm ghim và đặt lại độ rộng bằng viền `border-app-border`; giữ cùng quy tắc trong light/dark theme.

## 14. Responsive cho phân hệ sinh viên

- Mọi màn hình thuộc phân hệ sinh viên (các trang sinh viên tự thao tác: nhận phòng, yêu cầu, hồ sơ cá nhân...) phải responsive đầy đủ trên di động, không chỉ tối ưu cho desktop.
- Với màn hình có bảng dữ liệu, ở breakpoint mobile mỗi dòng bảng phải chuyển thành một card riêng thay vì giữ dạng bảng cuộn ngang. Mỗi trường dữ liệu trong card hiển thị theo cặp nhãn - giá trị, xếp dọc, dễ đọc trên màn hình hẹp.
- Card mobile phải giữ nguyên đầy đủ dữ liệu và hành động (xem, sửa, hủy...) như dòng bảng desktop tương ứng; hành động đặt ở cuối hoặc góc phải card, dùng chung logic, nhãn và bản dịch với chế độ bảng.
- Badge trạng thái, mức độ trong card mobile vẫn dùng đúng pattern `status-badge` như trong bảng desktop.
- Việc chuyển đổi bảng và card theo breakpoint phải xử lý ở component dùng chung, không viết CSS ẩn/hiện riêng lẻ trong từng page của phân hệ sinh viên.
- Trước khi bàn giao, kiểm tra danh sách của phân hệ sinh viên tối thiểu ở mobile (~375-420px), tablet và desktop để đảm bảo dữ liệu không bị cắt hoặc tràn ngang.

## 15. Lớp nổi: menu, dropdown, popover

- Mọi lớp nổi (menu cột, menu thao tác, dropdown, popover) phải dùng `FloatingLayer` trong `src/common/components/FloatingLayer`. Component này render ra `document.body` bằng portal với `position: fixed`, nên không bị `overflow` của bảng hay modal cắt mất.
- Không dùng `position: absolute` + `z-index` cho lớp nổi nằm trong vùng có `overflow-auto/hidden`; tăng `z-index` không khắc phục được việc bị cắt.
- Lớp nổi tự lật lên trên khi phía dưới không đủ chỗ, không tràn mép màn hình, bám theo khi cuộn, đóng khi click ra ngoài hoặc bấm `Esc`. Bấm `Esc` trong dropdown chỉ đóng dropdown, không đóng modal chứa nó.
- Thứ tự lớp: header bảng `z-10`/`z-20`, sidebar `z-40`, modal `z-[80]`, lớp nổi `z-[90]`, toast `z-[100]`. Toast luôn nằm trên cùng để lỗi phát sinh trong modal vẫn nhìn thấy (mục 19).
- Modal mở chồng lên một modal khác phải nằm lớp cao hơn modal bên dưới (với `DetailDialog` truyền `layerClassName`), không để modal mở sau bị chìm.
- Không đọc `ref.current` trong lúc render để làm phần tử neo; dùng callback ref (`useState<HTMLElement | null>`).

## 16. Cột thao tác trong bảng

- Cột thao tác dùng `createActionsColumn({ header, getActions })` với danh sách `RowAction`; không tự xếp nhiều nút trong ô.
- **Từ 2 thao tác trở lên**: hiển thị icon `Ellipsis` (⋯) và gom vào menu. Rê chuột mở sau khoảng 120ms, rời chuột đóng sau khoảng 200ms; trên thiết bị cảm ứng chạm để mở; hỗ trợ bàn phím (`Enter`/`Space`/`↓` mở, `↑`/`↓` chuyển mục, `Esc` đóng). Mỗi lúc chỉ mở một menu.
- **Chỉ 1 thao tác**: hiển thị thẳng nút icon đó (có tooltip và `aria-label`), không dùng menu hover. `RowActionMenu` tự quyết định dựa trên số thao tác còn hiển thị.
- Thao tác ẩn theo trạng thái dùng `hidden`; theo quyền dùng `permission`; bị khóa dùng `disabled` kèm `disabledReason`. Không còn thao tác nào thì hiển thị `—`.
- Thao tác nguy hiểm (xóa, hủy, khóa tài khoản...) khai báo `tone: 'danger'`: chữ đỏ, luôn nằm cuối menu và tách bằng đường kẻ.
- Không để nút "⋮" không có chức năng. Bảng không có thao tác thật thì bỏ hẳn cột thao tác (và cột checkbox nếu không có thao tác hàng loạt).
- Click vào thao tác không được kích hoạt `onRowClick` của dòng. Trên mobile card, thao tác hiển thị ở góc phải card.
- Ngoại lệ được giữ nút trực tiếp: thao tác chính cần nổi bật của sinh viên (ví dụ nút "Thanh toán") và bảng dạng form (bảng nháp phòng, bậc giá, checklist nhận phòng).

## 17. Thẻ thống kê `StatCard`

- Hàng thẻ chỉ số dùng `StatCard` đặt trong `StatCardGrid count={số thẻ}`; không tự viết card thống kê riêng trong page.
- Bố cục thẻ: icon căn giữa dọc bên trái; cột bên phải mỗi thông tin một dòng: nhãn, giá trị, dòng phụ (`trend`/`note`), `meta`. Không gom nhiều thông tin vào cùng một dòng.
- `tone` chọn trong `blue | green | orange | red | violet | neutral` theo ý nghĩa: `blue` số lượng chung, `green` hoàn thành/tỷ lệ tốt, `orange` chờ xử lý, `red` quá hạn/nguy hiểm, `violet` thông tin khác, `neutral` thẻ phụ. Màu lấy từ token qua class `stat-tone-*`, không truyền màu trực tiếp.
- Mỗi thẻ hiển thị linh hoạt 1–3 thông tin: `value` (bắt buộc), một dòng phụ là `trend` (tăng/giảm %) **hoặc** `note` (icon + chữ), và `meta` tối đa 2 cặp nhãn–giá trị. Đơn vị đặt ở `unit`, không ghép vào chuỗi giá trị.
- `trend.positiveIsGood = false` khi tăng là xấu (nợ quá hạn, sự cố) để đảo màu xanh/đỏ.
- Thẻ dùng để lọc nhanh thì truyền `onClick` và `active`; bấm lại thẻ đang chọn thì bỏ lọc.
- Màn có 5–6 thẻ hoặc khu vực hẹp dùng `size="sm"`. Giá trị dùng cỡ chữ `22px`, phần chữ còn lại `13px` theo mục 10.
- Nền thẻ là màu tint phẳng; sóng trang trí là SVG mờ dùng `currentColor`, không dùng gradient.
- Màn danh sách thuộc `Quản lý yêu cầu` và `Quản lý thông báo` vẫn không hiển thị hàng thẻ thống kê (mục 8).

## 18. Thanh tìm kiếm và tìm kiếm nâng cao

- Màn có **hơn 2 trường lọc/tìm kiếm** (tính cả ô từ khóa) dùng `SearchToolbar`: ô từ khóa + nút `Tìm kiếm` + nút `Tìm kiếm nâng cao`; các trường còn lại đặt trong hộp thoại nâng cao bằng `SearchField`, `SearchSelect`, `SearchDateRange`. Màn có từ 2 trường trở xuống giữ dạng inline.
- Tìm theo từ khóa khi bấm `Tìm kiếm` hoặc `Enter`, không tự tìm trong lúc gõ. Ô từ khóa có nút ✕ để xóa nhanh.
- Hộp thoại nâng cao chỉnh trên bản nháp; chỉ áp dụng khi bấm `Áp dụng`; có `Đặt lại` về giá trị mặc định; `Esc` hoặc click nền thì đóng mà không áp dụng.
- Bộ lọc đang khác mặc định phải hiển thị thành chip dưới thanh tìm kiếm (`activeChips`), mỗi chip có ✕ để bỏ riêng, kèm `Xóa tất cả`. Nút nâng cao hiển thị số bộ lọc đang bật.
- Tab trạng thái dạng nút (lọc nhanh có số lượng) không tính là trường lọc và giữ nguyên trên thanh.
- Trang báo cáo giữ bộ chọn kỳ báo cáo (năm học, học kỳ, tháng) hiển thị qua prop `leading`; các bộ lọc khác đưa vào hộp thoại nâng cao.
- Nhãn trường dùng chung lấy từ `searchToolbar.fields.*`; thêm key mới ở cả `vi.ts` và `en.ts` khi cần.
- Bộ lọc phụ thuộc nhau (tòa → tầng/phòng) phải đặt lại trường con khi trường cha đổi trong bản nháp.

## 19. Báo lỗi và kết quả thao tác

- Mọi lỗi (gọi API thất bại, mất kết nối, server trả lỗi, dữ liệu nhập không hợp lệ) chỉ được báo bằng toast dùng chung: `const { notify } = useAppStore()` rồi `notify(message, 'error')`. Thao tác thành công dùng `notify(message, 'success')`, cảnh báo dùng `'warning'`.
- Không hiển thị lỗi trực tiếp trong giao diện: không có dải/khung đỏ, dòng chữ lỗi, hàng lỗi trong bảng, popover hay modal. Không giữ state `error` chỉ để render ra màn hình.
- Khi tải dữ liệu lỗi, giao diện giữ trạng thái bình thường như khi không có dữ liệu (bảng trống với `emptyContent`, giá trị `—`); nội dung lỗi chỉ nằm trong toast.
- Nội dung lỗi lấy từ server phải đi qua `localizeSystemText(message, t)`; lỗi mạng (`TypeError` của `fetch`) hiển thị câu chung đã dịch thay vì thông báo gốc của trình duyệt như "Failed to fetch".
- Tác vụ lặp lại theo chu kỳ (polling, tự làm mới) chỉ báo toast ở lần lỗi đầu tiên của một chuỗi lỗi liên tiếp, không báo lại mỗi lần thử.
- Modal chỉ để xem chi tiết mà không tải được dữ liệu thì báo toast rồi tự đóng, không để modal trống.
- Lỗi từ provider dùng chung (ví dụ kho thông báo) chỉ báo một lần tại provider, không báo lặp ở từng component hiển thị.
- Không dùng `window.alert()` của trình duyệt để báo lỗi hay kết quả; luôn dùng toast. Không dùng `window.confirm()`; mọi hộp xác nhận (xóa, hủy, đóng sớm...) dùng `ConfirmDialog` với `tone` phù hợp (`danger` cho thao tác không hoàn tác).
