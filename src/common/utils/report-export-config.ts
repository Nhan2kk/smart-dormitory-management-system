/** Automatic report identity; independent of column visibility and a page's generic heading. */
const reports: Record<string, { title: string; fileName: string }> = {
  'management-students': { title: 'DANH SÁCH SINH VIÊN', fileName: 'DanhSachSinhVien' },
  'facility-buildings': { title: 'DANH SÁCH TÒA NHÀ', fileName: 'DanhSachToaNha' },
  'facility-floors': { title: 'DANH SÁCH TẦNG', fileName: 'DanhSachTang' },
  'facility-rooms': { title: 'DANH SÁCH PHÒNG', fileName: 'DanhSachPhong' },
  'facility-assets': { title: 'DANH SÁCH TÀI SẢN', fileName: 'DanhSachTaiSan' },
  'facility-beds': { title: 'DANH SÁCH GIƯỜNG', fileName: 'DanhSachGiuong' },
  'records.list': { title: 'DANH SÁCH HỒ SƠ CƯ TRÚ', fileName: 'DanhSachHoSoCuTru' },
  'support-maintenance.list': {
    title: 'DANH SÁCH YÊU CẦU BẢO TRÌ',
    fileName: 'DanhSachYeuCauBaoTri',
  },
  'room-checkout-requests.list': {
    title: 'DANH SÁCH YÊU CẦU TRẢ PHÒNG',
    fileName: 'DanhSachYeuCauTraPhong',
  },
  'room-transfer-requests.list': {
    title: 'DANH SÁCH YÊU CẦU CHUYỂN PHÒNG',
    fileName: 'DanhSachYeuCauChuyenPhong',
  },
  'payments.receivables': { title: 'DANH SÁCH KHOẢN THU', fileName: 'DanhSachKhoanThu' },
  'payments.transactions': {
    title: 'DANH SÁCH GIAO DỊCH THANH TOÁN',
    fileName: 'DanhSachGiaoDichThanhToan',
  },
  'payments.room-utility-bills': {
    title: 'DANH SÁCH HÓA ĐƠN ĐIỆN NƯỚC THEO PHÒNG',
    fileName: 'DanhSachHoaDonDienNuocTheoPhong',
  },
  'payments.bills': { title: 'DANH SÁCH HÓA ĐƠN', fileName: 'DanhSachHoaDon' },
  'payments.reconciliation': {
    title: 'DANH SÁCH ĐỐI SOÁT THANH TOÁN',
    fileName: 'DanhSachDoiSoatThanhToan',
  },
  'utility-management.rooms': {
    title: 'DANH SÁCH ĐIỆN NƯỚC THEO PHÒNG',
    fileName: 'DanhSachDienNuocTheoPhong',
  },
  'registration-campaigns.list': { title: 'DANH SÁCH ĐỢT ĐĂNG KÝ', fileName: 'DanhSachDotDangKy' },
  'regulations.list': { title: 'DANH SÁCH VĂN BẢN QUY ĐỊNH', fileName: 'DanhSachVanBanQuyDinh' },
  'reports.debt': { title: 'BÁO CÁO CÔNG NỢ SINH VIÊN', fileName: 'BaoCaoCongNoSinhVien' },
  'reports.occupancy': { title: 'BÁO CÁO TỶ LỆ LẤP ĐẦY', fileName: 'BaoCaoTyLeLapDay' },
  'reports.rooms': { title: 'BÁO CÁO PHÒNG KÝ TÚC XÁ', fileName: 'BaoCaoPhongKyTucXa' },
  'reports.utility': { title: 'BÁO CÁO ĐIỆN NƯỚC', fileName: 'BaoCaoDienNuoc' },
  'reports.revenue-category': {
    title: 'BÁO CÁO DOANH THU THEO LOẠI THU',
    fileName: 'BaoCaoDoanhThuTheoLoaiThu',
  },
  'reports.revenue-top-rooms': {
    title: 'BÁO CÁO PHÒNG CÓ DOANH THU CAO NHẤT',
    fileName: 'BaoCaoPhongDoanhThuCaoNhat',
  },
  'access-control.users': {
    title: 'DANH SÁCH PHÂN QUYỀN NGƯỜI DÙNG',
    fileName: 'DanhSachPhanQuyenNguoiDung',
  },
  'access-control.audit-log': { title: 'LỊCH SỬ PHÂN QUYỀN', fileName: 'LichSuPhanQuyen' },
  'refund-logs.list': { title: 'NHẬT KÝ HOÀN TIỀN', fileName: 'NhatKyHoanTien' },
  'audit-logs.list': { title: 'NHẬT KÝ HỆ THỐNG', fileName: 'NhatKyHeThong' },
  'anomaly-model.training-history': {
    title: 'LỊCH SỬ HUẤN LUYỆN MÔ HÌNH',
    fileName: 'LichSuHuanLuyenMoHinh',
  },
  'notifications.management': { title: 'DANH SÁCH THÔNG BÁO', fileName: 'DanhSachThongBao' },
  'iot-incidents.list': { title: 'DANH SÁCH SỰ CỐ IOT', fileName: 'DanhSachSuCoIoT' },
  'iot-devices.list': { title: 'DANH SÁCH THIẾT BỊ IOT', fileName: 'DanhSachThietBiIoT' },
  'management-utility-tariffs': {
    title: 'DANH SÁCH BIỂU GIÁ ĐIỆN NƯỚC',
    fileName: 'DanhSachBieuGiaDienNuoc',
  },
}

function descriptiveName(title: string) {
  return (
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'D')
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean)
      .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
      .join('') || 'BaoCaoDuLieu'
  )
}

export function getReportExportConfig(
  tableId?: string,
  titleOverride?: string,
  now = new Date(),
  fallbackTitle?: string,
) {
  const report = reports[tableId ?? '']
  const title = (
    titleOverride?.trim() ||
    report?.title ||
    fallbackTitle?.trim() ||
    'BÁO CÁO DỮ LIỆU'
  ).slice(0, 200)
  const baseName = report?.fileName ?? descriptiveName(title).slice(0, 80)
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  )
  const stamp = `${parts.year}${parts.month}${parts.day}_${parts.hour}${parts.minute}${parts.second}`
  return {
    title,
    fileName: `${baseName}_${stamp}.xlsx`,
    unit: 'BAN QUẢN LÝ KÝ TÚC XÁ',
    reportCode: `${baseName}_${stamp}`,
    period: '',
  }
}
