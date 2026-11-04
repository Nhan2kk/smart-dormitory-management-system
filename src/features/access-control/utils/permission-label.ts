import type { TFunction } from 'i18next'
import type { PermissionDto } from '../api/access-control.api'
const chatPermissionKeys: Record<string, string> = {
  'tin_nhan.su_dung': 'supportChat.permissionUse',
  'tin_nhan.xem': 'supportChat.permissionRead',
  'tin_nhan.tra_loi': 'supportChat.permissionReply',
}
export function permissionLabel(permission: PermissionDto, t: TFunction) {
  return chatPermissionKeys[permission.code]
    ? t(chatPermissionKeys[permission.code])
    : permission.name
}
export function permissionGroupLabel(group: string, t: TFunction) {
  return group === 'Tin nhắn hỗ trợ' ? t('supportChat.title') : group
}
