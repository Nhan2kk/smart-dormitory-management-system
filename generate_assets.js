const viAssets = {
  title: 'Quản lý tài sản',
  declare: 'Khai báo tài sản',
  searchPlaceholder: 'Tìm kiếm tài sản...',
  singleBed: 'Giường đơn',
  bunkBed: 'Giường tầng',
  tabs: {
    allAssets: 'Tất cả tài sản',
    bedManagement: 'Quản lý giường'
  },
  addModal: {
    title: 'Thêm tài sản mới',
    basicInfo: 'Thông tin cơ bản',
    code: 'Mã tài sản',
    codePlaceholder: 'Nhập mã...',
    name: 'Tên tài sản',
    namePlaceholder: 'Nhập tên...',
    type: 'Loại tài sản',
    typePlaceholder: 'Nhập loại...',
    location: 'Vị trí',
    building: 'Tòa nhà',
    floor: 'Tầng',
    room: 'Phòng',
    save: 'Lưu tài sản',
    cancel: 'Hủy',
    requiredFields: 'Vui lòng nhập đầy đủ thông tin'
  },
  detailModal: {
    title: 'Chi tiết tài sản',
    generalInfoTab: 'Thông tin chung',
    historyTab: 'Lịch sử',
    code: 'Mã tài sản',
    name: 'Tên tài sản',
    location: 'Vị trí',
    condition: 'Tình trạng',
    status: 'Trạng thái',
    inUseDate: 'Ngày đưa vào sử dụng',
    general: 'Thông tin chung',
    none: 'Không có',
    performedBy: 'Thực hiện bởi',
    noHistory: 'Không có lịch sử',
    save: 'Lưu thay đổi',
    cancel: 'Đóng',
    deleteTitle: 'Xóa tài sản',
    deleteConfirm: 'Bạn có chắc chắn muốn xóa tài sản này?'
  },
  bedModal: {
    title: 'Chi tiết giường',
    roomLocation: 'Vị trí phòng',
    roomBelong: 'Thuộc phòng',
    specificLocation: 'Vị trí cụ thể',
    level: 'Tầng giường',
    levelTop: 'Tầng trên',
    levelBottom: 'Tầng dưới',
    bedCode: 'Mã giường',
    bedType: 'Loại giường',
    studentUsing: 'Sinh viên đang sử dụng',
    noStudent: 'Chưa có',
    updateStatus: 'Cập nhật trạng thái',
  },
  conditionMap: {
    good: 'Tốt',
    maintenance: 'Bảo trì',
    damaged: 'Hư hỏng'
  },
  statusMap: {
    active: 'Sẵn sàng',
    inactive: 'Ngưng sử dụng'
  },
  bedStatus: {
    empty: 'Trống',
    occupied: 'Đã xếp',
    reserved: 'Đã giữ chỗ',
    maintenance: 'Bảo trì',
    available: 'Khả dụng',
    inactive: 'Vô hiệu'
  }
};

const enAssets = {
  title: 'Asset Management',
  declare: 'Declare Asset',
  searchPlaceholder: 'Search assets...',
  singleBed: 'Single Bed',
  bunkBed: 'Bunk Bed',
  tabs: {
    allAssets: 'All Assets',
    bedManagement: 'Bed Management'
  },
  addModal: {
    title: 'Add New Asset',
    basicInfo: 'Basic Info',
    code: 'Asset Code',
    codePlaceholder: 'Enter code...',
    name: 'Asset Name',
    namePlaceholder: 'Enter name...',
    type: 'Asset Type',
    typePlaceholder: 'Enter type...',
    location: 'Location',
    building: 'Building',
    floor: 'Floor',
    room: 'Room',
    save: 'Save Asset',
    cancel: 'Cancel',
    requiredFields: 'Please fill out required fields'
  },
  detailModal: {
    title: 'Asset Details',
    generalInfoTab: 'General Info',
    historyTab: 'History',
    code: 'Asset Code',
    name: 'Asset Name',
    location: 'Location',
    condition: 'Condition',
    status: 'Status',
    inUseDate: 'In Use Date',
    general: 'General Info',
    none: 'None',
    performedBy: 'Performed By',
    noHistory: 'No history',
    save: 'Save Changes',
    cancel: 'Close',
    deleteTitle: 'Delete Asset',
    deleteConfirm: 'Are you sure you want to delete this asset?'
  },
  bedModal: {
    title: 'Bed Details',
    roomLocation: 'Room Location',
    roomBelong: 'Belongs to Room',
    specificLocation: 'Specific Location',
    level: 'Bed Level',
    levelTop: 'Top',
    levelBottom: 'Bottom',
    bedCode: 'Bed Code',
    bedType: 'Bed Type',
    studentUsing: 'Student Using',
    noStudent: 'None',
    updateStatus: 'Update Status',
  },
  conditionMap: {
    good: 'Good',
    maintenance: 'Maintenance',
    damaged: 'Damaged'
  },
  statusMap: {
    active: 'Ready',
    inactive: 'Inactive'
  },
  bedStatus: {
    empty: 'Empty',
    occupied: 'Occupied',
    reserved: 'Reserved',
    maintenance: 'Maintenance',
    available: 'Available',
    inactive: 'Inactive'
  }
};

const fs = require("fs");
fs.writeFileSync("d:/Nam_4/DATN/smart-dormitory-management-system/assets_vi.json", JSON.stringify(viAssets, null, 2));
fs.writeFileSync("d:/Nam_4/DATN/smart-dormitory-management-system/assets_en.json", JSON.stringify(enAssets, null, 2));
console.log("Done");
