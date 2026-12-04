import { localizeRoomUtilityText } from './room-utility-system-text'
import { formatDateTime } from './date'
import type { TFunction } from 'i18next'

/** Mốc thời gian ISO 8601 mà server cũ in thẳng vào nội dung thông báo. */
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/

/**
 * Server, IoT và AI service lưu sẵn câu tiếng Việt (tiêu đề/nội dung thông báo, lý do cảnh báo,
 * kết quả train model). Module này nhận diện các mẫu câu đó và dựng lại theo ngôn ngữ đang chọn,
 * nên dịch được cả dữ liệu cũ đã lưu trong DB. Câu không khớp mẫu nào được giữ nguyên.
 */

type Params = Record<string, string | number>
type Rule = {
  pattern: RegExp
  key: string
  params?: (match: RegExpMatchArray, t: TFunction) => Params
}

const NUMBER = '([\\d.,]+)'

/** Câu cố định (không có tham số) -> key trong `systemText.fixed`. */
const FIXED_TEXTS: Record<string, string> = {
  // Thông báo đăng ký KTX
  'Đăng ký KTX đã được ghi nhận': 'registrationSubmitted',
  'Ban quản lý đã đăng ký KTX cho bạn': 'registrationByStaff',
  'Đăng ký KTX đã được hủy': 'registrationCancelled',
  'Bạn đã hủy đăng ký KTX.': 'registrationCancelledContent',
  'Đăng ký KTX thành công': 'registrationApproved',
  // Câu cũ vẫn còn trong các thông báo đã lưu trước khi đổi chữ.
  'Đăng ký KTX đã được duyệt': 'registrationApproved',
  'Bạn có thể tiếp tục thủ tục nhận phòng.': 'registrationApprovedContent',
  'Đăng ký KTX bị từ chối': 'registrationRejected',
  'Đăng ký KTX đã hết hạn': 'registrationExpired',
  'Đăng ký hết hạn thanh toán và giường đã được trả lại.': 'registrationExpiredContent',
  // Trả phòng
  'Yêu cầu trả phòng mới': 'checkoutSubmitted',
  'Sinh viên đã gửi yêu cầu trả phòng.': 'checkoutSubmittedContent',
  'Yêu cầu trả phòng đã được xử lý': 'checkoutProcessed',
  'Yêu cầu đang chờ tất toán. Vui lòng kiểm tra các khoản cần thanh toán.':
    'checkoutAwaitingSettlement',
  'Yêu cầu đã được duyệt. Giường sẽ được giải phóng sau ngày trả phòng.': 'checkoutApprovedContent',
  'Yêu cầu trả phòng bị từ chối': 'checkoutRejected',
  'Yêu cầu trả phòng đã hoàn tất': 'checkoutCompleted',
  'Bạn đã hoàn tất trả phòng.': 'checkoutCompletedContent',
  'Yêu cầu trả phòng đã được duyệt': 'checkoutApproved',
  'Các khoản tất toán đã hoàn thành.': 'settlementCompleted',
  'Đã hoàn tất trả phòng': 'checkoutVacated',
  'Giường đã được giải phóng và hồ sơ lưu trú đã cập nhật.': 'checkoutVacatedContent',
  // Chuyển phòng
  'Yêu cầu chuyển phòng mới': 'transferSubmitted',
  'Sinh viên đã gửi yêu cầu chuyển phòng.': 'transferSubmittedContent',
  'Sinh viên đã gửi yêu cầu chuyển phòng khi nhận phòng.': 'transferSubmittedAtCheckIn',
  'Yêu cầu chuyển phòng đã được xử lý': 'transferProcessed',
  'Yêu cầu đã được duyệt. Vui lòng hoàn tất nhận phòng mới.': 'transferApprovedContent',
  'Yêu cầu đang chờ tất toán. Vui lòng kiểm tra các khoản cần thanh toán hoặc hoàn trả.':
    'transferAwaitingSettlement',
  'Yêu cầu chuyển phòng bị từ chối': 'transferRejected',
  'Chuyển phòng đã hoàn tất': 'transferCompleted',
  'Yêu cầu chuyển phòng đã được hoàn tất.': 'transferCompletedContent',
  'Yêu cầu chuyển phòng hết hạn': 'transferExpired',
  'Hạn tất toán đã qua và giường dự kiến được giải phóng.': 'transferExpiredContent',
  // Sửa chữa
  'Yêu cầu sửa chữa mới': 'maintenanceSubmitted',
  'Sinh viên đã gửi yêu cầu sửa chữa.': 'maintenanceSubmittedContent',
  'Có sự cố được ghi nhận khi nhận phòng.': 'maintenanceFromCheckIn',
  'Yêu cầu đã được tiếp nhận': 'maintenanceReceived',
  'Nhân viên đã tiếp nhận yêu cầu sửa chữa của bạn.': 'maintenanceReceivedContent',
  'Yêu cầu sửa chữa bị từ chối': 'maintenanceRejected',
  'Yêu cầu đã sửa xong': 'maintenanceRepaired',
  'Yêu cầu đã sửa xong. Vui lòng xác nhận kết quả sửa chữa.': 'maintenanceRepairedContent',
  'Sinh viên đã xác nhận sửa chữa': 'maintenanceConfirmed',
  'Sinh viên xác nhận sự cố đã được khắc phục.': 'maintenanceConfirmedContent',
  'Yêu cầu sửa chữa cần xử lý lại': 'maintenanceReopened',
  'Sinh viên phản hồi sự cố chưa được khắc phục.': 'maintenanceReopenedContent',
  'Yêu cầu sửa chữa tự hoàn tất': 'maintenanceAutoCompleted',
  'Yêu cầu đã được tự động xác nhận sau thời hạn phản hồi.': 'maintenanceAutoCompletedContent',
  'Đã gửi yêu cầu sửa chữa': 'maintenanceSubmittedStudent',
  'BQL sẽ tiếp nhận và xử lý yêu cầu của bạn.': 'maintenanceSubmittedStudentContent',
  // Chuyển phòng — bước hẹn & kiểm tra tài sản phòng cũ, tất toán, hoàn trả
  'Đã gửi yêu cầu chuyển phòng': 'transferSubmittedStudent',
  'BQL sẽ tiếp nhận và hẹn ngày kiểm tra tài sản phòng hiện tại của bạn.':
    'transferSubmittedStudentContent',
  'Đã ghi nhận xác nhận chênh lệch tiền phòng': 'transferPriceAcknowledged',
  'BQL đã hẹn ngày kiểm tra phòng': 'inspectionScheduled',
  'BQL đã kiểm tra tài sản phòng': 'transferInspected',
  'BQL đã kiểm tra tài sản phòng hiện tại, không ghi nhận hư hao. Yêu cầu đang chờ BQL duyệt.':
    'transferInspectedNoDamage',
  'Yêu cầu chuyển phòng sẵn sàng duyệt': 'transferReadyToApprove',
  'Đã kiểm tra tài sản phòng cũ, có thể phê duyệt yêu cầu chuyển phòng.':
    'transferReadyToApproveContent',
  'Đã hoàn trả tiền chênh lệch chuyển phòng': 'transferRefunded',
  'BQL đã hoàn trả khoản chênh lệch tiền phòng cho bạn.': 'transferRefundedContent',
  'Các khoản tất toán đã hoàn thành. Vui lòng hoàn tất nhận phòng mới.': 'transferSettledContent',
  'Sinh viên đã tất toán, chuyển phòng đã hoàn tất.': 'transferSettledStaffContent',
  'Sinh viên không tất toán đúng hạn, giường dự kiến đã được giải phóng.':
    'transferExpiredStaffContent',
  'Yêu cầu chuyển phòng đã được hoàn tất. Vui lòng hoàn tất nhận phòng mới.':
    'transferForceCompletedContent',
  // Trả phòng — tiếp nhận, kiểm tra, tất toán
  'Đã gửi yêu cầu trả phòng': 'checkoutSubmittedStudent',
  'BQL sẽ tiếp nhận và xác nhận ngày kiểm tra phòng với bạn.': 'checkoutSubmittedStudentContent',
  'Cần thanh toán khoản phát sinh khi trả phòng': 'checkoutOwes',
  'Đã gửi khoản thanh toán cho sinh viên': 'checkoutBilledStaff',
  'Đã kiểm tra phòng xong': 'checkoutInspected',
  'BQL đã kiểm tra phòng xong, yêu cầu của bạn đang chờ hoàn tiền & duyệt.':
    'checkoutInspectedContent',
  'Yêu cầu trả phòng sẵn sàng hoàn tiền & duyệt': 'checkoutReadyStaff',
  'Đã ghi nhận thanh toán': 'checkoutSettledPaid',
  'Các khoản phát sinh khi trả phòng đã được thanh toán. Yêu cầu đang chờ BQL hoàn tiền và duyệt.':
    'checkoutSettledPaidContent',
  'Sinh viên đã thanh toán, có thể hoàn tiền & duyệt': 'checkoutSettledPaidStaff',
  'Yêu cầu trả phòng đã hết hạn': 'checkoutExpired',
  'Yêu cầu trả phòng của bạn đã quá ngày dự kiến mà chưa được xử lý. Vui lòng tạo yêu cầu mới nếu vẫn muốn trả phòng.':
    'checkoutExpiredContent',
  // Nhận phòng, thanh toán, phân quyền
  'Đã hoàn tất nhận phòng': 'checkInCompletedStudent',
  'Biên bản nhận phòng đã được khoá để đối chiếu khi trả phòng.': 'checkInCompletedStudentContent',
  'Sinh viên đã nhận phòng': 'checkInCompleted',
  'Sinh viên đã hoàn tất biên bản nhận phòng.': 'checkInCompletedContent',
  'Thanh toán hóa đơn thành công': 'billPaid',
  'Vai trò đã thay đổi': 'roleChanged',
  'Vai trò tài khoản của bạn đã được cập nhật.': 'roleChangedContent',
  'Quyền truy cập đã thay đổi': 'permissionsChanged',
  'Quyền riêng của tài khoản bạn đã được cập nhật.': 'userPermissionsChangedContent',
  'Tài khoản đã được kích hoạt': 'accountActivated',
  'Bạn có thể sử dụng lại tài khoản.': 'accountActivatedContent',
  // Cảnh báo IoT và train model AI
  'Nguyên nhân nhận diện:': 'detectedReasons',
  'Không ghi nhận điện năng, kể cả điện chờ: nghi công tơ hoặc cảm biến bị đứng.':
    'reasonZeroElectricity',
  'Đã train lại và áp dụng model mới': 'retrainActivated',
  'Model mới không đạt yêu cầu, giữ nguyên model đang chạy': 'retrainRejected',
  'Bị gián đoạn do service khởi động lại': 'retrainInterrupted',
  'Chưa cấu hình ANOMALY_MODEL_STORE_DIR cho AI service': 'retrainNotConfigured',
}

const ROLE_KEYS: Record<string, string> = {
  'Quản trị viên': 'ADMIN',
  'Nhân viên': 'EMPLOYEE',
  'Sinh viên': 'STUDENT',
}

const METRIC_KEYS: Record<string, string> = {
  'điện năng': 'consumptionKwh',
  'công suất đỉnh': 'peakPowerW',
  'lượng nước': 'consumptionLiters',
  'lưu lượng nước đỉnh': 'peakFlowRateLpm',
}

const RULES: Rule[] = [
  {
    pattern: /^\[CẢNH BÁO IOT\] Phát hiện (\w+) tại phòng (.+)$/,
    key: 'iotAlertTitle',
    params: (m, t) => ({ type: iotIncidentTypeLabel(m[1], t), room: m[2] }),
  },
  {
    pattern: new RegExp(`^Mức độ: (\\w+) \\(Điểm rủi ro: ${NUMBER}\\)$`),
    key: 'iotAlertSeverity',
    params: (m, t) => ({
      severity: t(`iotIncidents.severities.${m[1]}`, { defaultValue: m[1] }),
      score: Math.round(Number(m[2].replace(',', '.')) * 100),
    }),
  },
  {
    pattern: /^(.+ · Phòng .+)\. Vui lòng thanh toán trước (.+)\.$/,
    key: 'registrationByStaffContent',
    params: (m) => ({ place: m[1], date: m[2] }),
  },
  {
    pattern: /^Vui lòng thanh toán trước (.+)\.$/,
    key: 'registrationPayBefore',
    // Thông báo cũ lưu hạn dạng ISO UTC (2026-11-16T10:24:27.97Z): đổi sang "HH:mm dd/MM/yyyy" giờ Việt Nam.
    // Thông báo mới server đã viết sẵn dạng này nên giữ nguyên.
    params: (m) => ({ date: ISO_INSTANT.test(m[1]) ? formatDateTime(m[1]) : m[1] }),
  },
  {
    pattern: /^Lý do: (.*)$/s,
    key: 'reason',
    params: (m, t) => ({
      reason: m[1] === 'Không được cung cấp' ? t('systemText.reasonNotProvided') : m[1],
    }),
  },
  {
    pattern: /^Hóa đơn (.+) đã được thanh toán\.$/,
    key: 'billPaidContent',
    params: (m) => ({ title: m[1] }),
  },
  {
    pattern: /^Quyền của vai trò (.+) đã được cập nhật\.$/,
    key: 'rolePermissionsChangedContent',
    params: (m, t) => ({
      role: ROLE_KEYS[m[1]] ? t(`systemText.roles.${ROLE_KEYS[m[1]]}`) : m[1],
    }),
  },
  {
    pattern: /^Yêu cầu đã sửa xong\. Bạn cần xác nhận kết quả và thanh toán phí sửa chữa (.+)\.$/,
    key: 'maintenanceRepairedWithFee',
    params: (m) => ({ amount: m[1] }),
  },
  // Luồng chuyển phòng / trả phòng (câu có tham số)
  {
    pattern:
      /^BQL sẽ kiểm tra tài sản phòng hiện tại của bạn vào ngày (.+) trước khi xét duyệt chuyển phòng\. Vui lòng có mặt để bàn giao\.$/,
    key: 'transferInspectionScheduledContent',
    params: (m) => ({ date: m[1] }),
  },
  {
    pattern:
      /^BQL đã kiểm tra tài sản phòng hiện tại, ghi nhận khoản đền bù (\S+)đ\. Yêu cầu đang chờ BQL duyệt\.$/,
    key: 'transferInspectedCompensation',
    params: (m) => ({ amount: m[1] }),
  },
  {
    pattern:
      /^Bạn đã xác nhận (thanh toán thêm|nhận hoàn) (\S+)đ tiền chênh lệch phòng\. Yêu cầu đang chờ BQL xử lý\.$/,
    key: 'transferPriceAckContent',
    params: (m, t) => ({
      kind: t(
        m[1] === 'thanh toán thêm'
          ? 'roomTransfer.details.priceAckExtra'
          : 'roomTransfer.details.priceAckRefund',
      ),
      amount: m[2],
    }),
  },
  {
    pattern: /^BQL sẽ kiểm tra phòng của bạn vào ngày (.+)\. Vui lòng có mặt để bàn giao phòng\.$/,
    key: 'checkoutInspectionScheduledContent',
    params: (m) => ({ date: m[1] }),
  },
  {
    pattern:
      /^Sau khi kiểm tra phòng, bạn còn phải thanh toán (\S+)đ\. Vui lòng thanh toán để BQL duyệt yêu cầu trả phòng\.$/,
    key: 'checkoutOwesContent',
    params: (m) => ({ amount: m[1] }),
  },
  {
    pattern:
      /^Sinh viên (\S+) gửi yêu cầu trả phòng, dự kiến trả ngày (\S+), đề xuất kiểm tra ngày (\S+)\.$/,
    key: 'checkoutSubmittedStaffContent',
    params: (m) => ({ student: m[1], checkoutDate: m[2], inspectionDate: m[3] }),
  },
  {
    pattern: /^Sinh viên (\S+) còn phải thanh toán (\S+)đ sau kiểm tra phòng\.$/,
    key: 'checkoutBilledStaffContent',
    params: (m) => ({ student: m[1], amount: m[2] }),
  },
  {
    pattern: /^Sinh viên (\S+) không còn khoản phải nộp, có thể hoàn tiền & duyệt\.$/,
    key: 'checkoutReadyStaffContent',
    params: (m) => ({ student: m[1] }),
  },
  {
    pattern: /^Sinh viên (\S+) đã thanh toán hết khoản phát sinh khi trả phòng\.$/,
    key: 'checkoutSettledPaidStaffContent',
    params: (m) => ({ student: m[1] }),
  },
  {
    pattern: /^Yêu cầu trả phòng của sinh viên (\S+) đã được duyệt\.$/,
    key: 'checkoutApprovedStaffContent',
    params: (m) => ({ student: m[1] }),
  },
  {
    pattern: /^Yêu cầu trả phòng của sinh viên (\S+) đã quá ngày dự kiến mà chưa được xử lý\.$/,
    key: 'checkoutExpiredStaffContent',
    params: (m) => ({ student: m[1] }),
  },
  // Lý do từ AI service
  {
    pattern: new RegExp(
      `^Điện áp thấp bất thường \\(${NUMBER}V < 190V\\) gây nguy cơ sụt áp hệ thống\\.$`,
    ),
    key: 'reasonLowVoltage',
    params: (m) => ({ voltage: m[1] }),
  },
  {
    pattern: new RegExp(
      `^(Điện|Nước) 24h qua gấp ${NUMBER} lần mức nền của phòng (\\d+) người, vượt dải bình thường đã học( \\(phòng không có sinh viên cư trú[^)]*\\))?\\.$`,
    ),
    key: 'reasonAboveBaseline',
    params: (m, t) => ({
      metric: t(`systemText.utilities.${m[1] === 'Điện' ? 'electricity' : 'water'}`),
      ratio: m[2],
      occupants: m[3],
      emptyNote: m[4]
        ? t(`systemText.emptyRoomUsage.${m[1] === 'Điện' ? 'electricity' : 'water'}`)
        : '',
    }),
  },
  {
    pattern: new RegExp(
      `^(.+?) ${NUMBER} (kWh|W|L|L/phút) vượt mức cao nhất từng ghi nhận của phòng (\\d+) người trong dữ liệu bình thường\\.$`,
    ),
    key: 'reasonAboveMaxSeen',
    params: (m, t) => {
      const metricKey = METRIC_KEYS[m[1].toLocaleLowerCase('vi')]
      return {
        metric: metricKey ? t(`systemText.metrics.${metricKey}`) : m[1],
        value: m[2],
        unit: unitLabel(m[3], t),
        occupants: m[4],
      }
    },
  },
  {
    pattern: new RegExp(
      `^Dòng nước chảy liên tục \\((\\d+) phút, ${NUMBER} L/phút\\) trong khung giờ đêm \\(1h-5h\\)\\.$`,
    ),
    key: 'reasonNightContinuousWater',
    params: (m) => ({ minutes: m[1], flow: m[2] }),
  },
  {
    pattern: new RegExp(
      `^Điện năng tiêu thụ \\(${NUMBER} kWh\\) gấp ${NUMBER} lần mức trung bình 24h qua \\(${NUMBER} kWh\\)\\.$`,
    ),
    key: 'reasonElectricityVsAverage',
    params: (m) => ({ value: m[1], ratio: m[2], average: m[3] }),
  },
  {
    pattern: new RegExp(
      `^Công suất đỉnh ${NUMBER}W đạt mức cao bất thường đối với phòng (\\d+) người\\.$`,
    ),
    key: 'reasonPeakPowerHigh',
    params: (m) => ({ power: m[1], occupants: m[2] }),
  },
  {
    pattern: new RegExp(
      `^Lượng nước tiêu thụ \\(${NUMBER} Lít\\) gấp ${NUMBER} lần mức trung bình 24h qua \\(${NUMBER} Lít\\)\\.$`,
    ),
    key: 'reasonWaterVsAverage',
    params: (m) => ({ value: m[1], ratio: m[2], average: m[3] }),
  },
  {
    pattern:
      /^Phát hiện dòng nước duy trì liên tục qua (\d+) giờ \(nguy cơ rò rỉ van\/bồn cầu\)\.$/,
    key: 'reasonContinuousWaterHours',
    params: (m) => ({ hours: m[1] }),
  },
  // Lý do từ bộ luật của IoT service
  {
    pattern: new RegExp(
      `^Công suất đỉnh vượt ngưỡng nguy hiểm: ${NUMBER}W >= ${NUMBER}W \\(Nguy cơ chập cháy/nhảy CB\\)$`,
    ),
    key: 'ruleOverloadDanger',
    params: (m) => ({ value: m[1], threshold: m[2] }),
  },
  {
    pattern: new RegExp(`^Công suất tiêu thụ cao bất thường: ${NUMBER}W >= ${NUMBER}W$`),
    key: 'ruleOverloadWarning',
    params: (m) => ({ value: m[1], threshold: m[2] }),
  },
  {
    pattern: new RegExp(`^Sụt áp lưới điện: Điện áp thấp nhất ${NUMBER}V < ${NUMBER}V$`),
    key: 'ruleVoltageDrop',
    params: (m) => ({ value: m[1], threshold: m[2] }),
  },
  {
    pattern: new RegExp(
      `^Quá áp lưới điện: Điện áp trung bình ${NUMBER}V > ${NUMBER}V \\(Nguy cơ hỏng thiết bị\\)$`,
    ),
    key: 'ruleVoltageSpike',
    params: (m) => ({ value: m[1], threshold: m[2] }),
  },
  {
    pattern: new RegExp(
      `^Lưu lượng nước tăng vọt cực lớn: ${NUMBER} L/phút >= ${NUMBER} L/phút \\(Nguy cơ vỡ đường ống\\)$`,
    ),
    key: 'ruleWaterSpikeDanger',
    params: (m) => ({ value: m[1], threshold: m[2] }),
  },
  {
    pattern: new RegExp(`^Lưu lượng nước cao bất thường: ${NUMBER} L/phút >= ${NUMBER} L/phút$`),
    key: 'ruleWaterSpikeWarning',
    params: (m) => ({ value: m[1], threshold: m[2] }),
  },
  {
    pattern: new RegExp(
      `^Nghi vấn rò rỉ nước ban đêm \\((\\d+)h-(\\d+)h\\): Chảy liên tục (\\d+) phút với lưu lượng ${NUMBER} L/phút$`,
    ),
    key: 'ruleNightLeak',
    params: (m) => ({ from: m[1], to: m[2], minutes: m[3], flow: m[4] }),
  },
  // Kết quả train lại model AI
  {
    pattern: new RegExp(
      `^Báo động khi phòng bình thường ${NUMBER} lần/phòng/ngày, vượt ngưỡng ${NUMBER}$`,
    ),
    key: 'gateFalseAlerts',
    params: (m) => ({ value: m[1], threshold: m[2] }),
  },
  {
    pattern: new RegExp(
      `^Báo động khi phòng kiểm thử còn bình thường \\(trước sự cố\\) ${NUMBER}/phòng/ngày vượt ngưỡng$`,
    ),
    key: 'gateFalseAlertsBeforeEvent',
    params: (m) => ({ value: m[1] }),
  },
  {
    pattern: /^Bắt sự cố (\S+) kém hơn model đang chạy \((\d+%) < (\d+%)\)$/,
    key: 'gateRecallDropped',
    params: (m) => ({ kind: m[1], value: m[2], current: m[3] }),
  },
  {
    pattern: /^Không đọc được telemetry từ MongoDB: (.*)$/s,
    key: 'telemetryReadFailed',
    params: (m) => ({ error: m[1] }),
  },
]

function unitLabel(unit: string, t: TFunction) {
  return unit === 'L/phút' ? t('systemText.units.litersPerMinute') : unit
}

export function iotIncidentTypeLabel(type: string, t: TFunction) {
  return t(`iotIncidents.types.${type}`, { defaultValue: type })
}

function localizeLine(line: string, t: TFunction): string {
  const chatFixed: Record<string, string> = {
    'Cuộc trò chuyện đã được giải quyết. Bạn có thể đánh giá chất lượng hỗ trợ.': 'systemClosed',
    'Cuộc trò chuyện đã được mở lại': 'systemReopened',
    'Cuộc trò chuyện tự đóng do không có phản hồi thêm từ sinh viên.': 'systemAutoClosed',
    'Ban quản lý đã trả lời': 'notificationTitle',
    'Bạn có tin nhắn hỗ trợ mới từ ban quản lý.': 'notificationBody',
  }
  if (chatFixed[line]) return t(`supportChat.${chatFixed[line]}`)
  const chatAssignee = line.match(/^Nhân viên (.+) đang hỗ trợ bạn$/)
  if (chatAssignee) return t('supportChat.systemAssignee', { name: chatAssignee[1] })
  const chatMaintenance = line.match(/^Đã tạo yêu cầu bảo trì #(.+)$/)
  if (chatMaintenance) return t('supportChat.systemMaintenance', { id: chatMaintenance[1] })
  const chatOffHours = line.match(/^Ban quản lý đã nhận tin, sẽ phản hồi từ (.+)\.$/)
  if (chatOffHours) return t('supportChat.systemOffHours', { time: chatOffHours[1] })
  const bullet = line.match(/^(\s*[•\-*]\s+)(.*)$/s)
  if (bullet) return bullet[1] + localizeLine(bullet[2], t)
  const trimmed = line.trim()
  if (!trimmed) return line
  const monitoringKey = MONITORING_TEXTS[trimmed]
  if (monitoringKey) return t(`observability.messages.${monitoringKey}`)
  const utilityText = localizeRoomUtilityText(trimmed, t)
  if (utilityText) return utilityText
  const fixedKey = FIXED_TEXTS[trimmed]
  if (fixedKey) return t(`systemText.fixed.${fixedKey}`)
  for (const rule of RULES) {
    const match = trimmed.match(rule.pattern)
    if (match) return t(`systemText.${rule.key}`, rule.params?.(match, t) ?? {})
  }
  return line
}

const MONITORING_TEXTS: Record<string, string> = {
  'Tạm thời không thể đọc lịch sử log.': 'storageUnavailable',
  'Giám sát đang tắt.': 'disabled',
  'Giám sát đang tắt trong cấu hình môi trường.': 'disabled',
  'Kết nối Redis đã phục hồi.': 'recovered',
  'Không thể kết nối hoặc thực thi lệnh Redis.': 'unavailable',
  'Kết nối Redis hoạt động.': 'redisUp',
  'Không thể kết nối Redis.': 'redisDown',
  'Kho lịch sử log hoạt động.': 'storageUp',
  'Kho log kết nối được nhưng chính sách tự xóa chưa sẵn sàng.': 'storageDegraded',
  'Chưa đọc được kho lịch sử log.': 'storageDown',
  'Chưa cấu hình bộ thu log Redis.': 'collectorMissing',
  'Bộ thu đang chạy nhưng thiếu đích ghi log Redis.': 'outputMissing',
  'Bộ thu đang thử ghi lại; lịch sử có thể cập nhật chậm.': 'collectorRetry',
  'Bộ thu log Redis hoạt động.': 'collectorUp',
  'Lần kiểm tra bộ thu bị gián đoạn.': 'collectorInterrupted',
  'Không truy cập được bộ thu log; Redis có thể vẫn hoạt động.': 'collectorDown',
}

/** Dịch câu hệ thống (có thể nhiều dòng) sang ngôn ngữ hiện tại; câu lạ được giữ nguyên. */
export function localizeSystemText(text: string | null | undefined, t: TFunction): string {
  if (!text) return text ?? ''
  return text
    .split('\n')
    .map((line) => localizeLine(line, t))
    .join('\n')
}
