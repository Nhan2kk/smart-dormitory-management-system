const fs = require('fs')

const viPath = 'd:/Nam_4/DATN/smart-dormitory-management-system/src/app/i18n/locales/vi.ts'
const enPath = 'd:/Nam_4/DATN/smart-dormitory-management-system/src/app/i18n/locales/en.ts'

const viAssetsObj = `    assets: {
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
        updateStatus: 'Cập nhật trạng thái'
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
    },`

const enAssetsObj = `    assets: {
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
        updateStatus: 'Update Status'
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
    },`

const viRoomsObj = `    rooms: {
      title: 'Quản lý phòng',
      add: 'Thêm phòng',
      totalRooms: 'Tổng số phòng',
      emptyRooms: 'Phòng trống',
      occupancyRate: 'Tỷ lệ lấp đầy',
      maintenance: 'Bảo trì',
      searchPlaceholder: 'Tìm kiếm phòng...',
      allFloors: 'Tất cả tầng',
      all: 'Tất cả',
      active: 'Đang sử dụng',
      table: {
        price: 'Giá phòng'
      },
      singleBed: 'Đơn',
      bunkBed: 'Tầng',
      emptyBeds: 'Giường trống',
      addModal: {
        title: 'Thêm phòng mới',
        roomCode: 'Mã phòng',
        codePlaceholder: 'VD: A101',
        useBunkBeds: 'Sử dụng giường tầng',
        save: 'Thêm phòng',
        cancel: 'Hủy',
        requiredFields: 'Vui lòng nhập đủ thông tin'
      },
      detailPanel: {
        title: 'Chi tiết phòng',
        deleteRoom: 'Xóa phòng',
        deleteConfirm: 'Bạn có chắc muốn xóa phòng này?',
        status: 'Trạng thái',
        areaSize: 'Diện tích',
        beds: 'Giường',
        bedCount: 'Số giường',
        occupancyRate: 'Tỷ lệ lấp đầy',
        basicInfo: 'Thông tin cơ bản',
        editInfo: 'Chỉnh sửa thông tin',
        roomName: 'Tên phòng',
        building: 'Tòa nhà',
        floor: 'Tầng',
        bedType: 'Loại giường',
        basePrice: 'Giá phòng',
        bedMap: 'Sơ đồ giường',
        cancel: 'Hủy bỏ',
        save: 'Lưu thay đổi',
        selectPrompt: 'Vui lòng chọn một phòng'
      }
    },`

const enRoomsObj = `    rooms: {
      title: 'Room Management',
      add: 'Add Room',
      totalRooms: 'Total Rooms',
      emptyRooms: 'Empty Rooms',
      occupancyRate: 'Occupancy Rate',
      maintenance: 'Maintenance',
      searchPlaceholder: 'Search rooms...',
      allFloors: 'All Floors',
      all: 'All',
      active: 'Active',
      table: {
        price: 'Room Price'
      },
      singleBed: 'Single',
      bunkBed: 'Bunk',
      emptyBeds: 'Empty Beds',
      addModal: {
        title: 'Add New Room',
        roomCode: 'Room Code',
        codePlaceholder: 'Ex: A101',
        useBunkBeds: 'Use bunk beds',
        save: 'Add Room',
        cancel: 'Cancel',
        requiredFields: 'Please fill out all required fields'
      },
      detailPanel: {
        title: 'Room Details',
        deleteRoom: 'Delete Room',
        deleteConfirm: 'Are you sure you want to delete this room?',
        status: 'Status',
        areaSize: 'Area Size',
        beds: 'Beds',
        bedCount: 'Bed Count',
        occupancyRate: 'Occupancy Rate',
        basicInfo: 'Basic Information',
        editInfo: 'Edit Information',
        roomName: 'Room Name',
        building: 'Building',
        floor: 'Floor',
        bedType: 'Bed Type',
        basePrice: 'Room Price',
        bedMap: 'Bed Map',
        cancel: 'Cancel',
        save: 'Save Changes',
        selectPrompt: 'Please select a room'
      }
    },`

let viContent = fs.readFileSync(viPath, 'utf8')
let enContent = fs.readFileSync(enPath, 'utf8')

// Replace assets in vi.ts
viContent = viContent.replace(
  /assets:\s*\{[\s\S]*?\}\n  \}\n\} as const/,
  viAssetsObj.slice(0, -1) + '\n  }\n} as const',
)

// Replace rooms in vi.ts
viContent = viContent.replace(
  /rooms:\s*\{[\s\S]*?assets:/,
  viRoomsObj + '\n' + viAssetsObj.split(':')[0] + ':',
)

// For en.ts, just inject rooms and assets before the closing brackets of facilities
// assuming it doesn't have them yet or they are incomplete.
if (enContent.includes('rooms:')) {
  enContent = enContent.replace(
    /rooms:\s*\{[\s\S]*?\}\n  \}\n\} as const/,
    enRoomsObj.slice(0, -1) + '\n  }\n} as const',
  )
} else {
  enContent = enContent.replace(
    /\n  \}\n\} as const/,
    '\n' + enRoomsObj.slice(0, -1) + '\n  }\n} as const',
  )
}

if (enContent.includes('assets:')) {
  enContent = enContent.replace(
    /assets:\s*\{[\s\S]*?\}\n  \}\n\} as const/,
    enAssetsObj.slice(0, -1) + '\n  }\n} as const',
  )
} else {
  enContent = enContent.replace(
    /\n  \}\n\} as const/,
    '\n' + enAssetsObj.slice(0, -1) + '\n  }\n} as const',
  )
}

fs.writeFileSync(viPath, viContent)
fs.writeFileSync(enPath, enContent)

console.log('Translations patched successfully!')
