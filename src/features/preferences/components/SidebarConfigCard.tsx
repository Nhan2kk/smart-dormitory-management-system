import { Info, PanelLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/store/theme.store'
import type { SidebarPosition } from '../../../common/types'
import { LayoutGlyph } from './LayoutGlyph'
import { OptionButton, SettingGroup, SettingGroups, SettingsCard } from './SettingsUi'

const POSITIONS: SidebarPosition[] = ['left', 'right', 'top', 'bottom']

/** Thẻ cấu hình sidebar: trạng thái thu gọn/mở rộng và vị trí trái/phải/trên/dưới. */
export function SidebarConfigCard() {
  const { t } = useTranslation()
  const { appearance, setAppearance } = useTheme()
  // Biểu tượng trạng thái vẽ theo vị trí đang chọn để người dùng thấy đúng hình dạng sẽ đổi.
  const position = appearance.sidebarPosition

  return (
    <SettingsCard
      icon={PanelLeft}
      title={t('preferences.sidebarConfig')}
      description={t('preferences.sidebarConfigDescription')}
    >
      <SettingGroups columns="lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <SettingGroup label={t('preferences.sidebarState')}>
          <div className="grid grid-cols-2 gap-2">
            {([true, false] as const).map((collapsed) => (
              <OptionButton
                key={String(collapsed)}
                selected={appearance.sidebarCollapsed === collapsed}
                onClick={() => setAppearance({ ...appearance, sidebarCollapsed: collapsed })}
              >
                <LayoutGlyph position={position} collapsed={collapsed} />
                {t(`preferences.sidebarStates.${collapsed ? 'collapsed' : 'expanded'}`)}
              </OptionButton>
            ))}
          </div>
        </SettingGroup>
        <SettingGroup label={t('preferences.sidebarPosition')}>
          <div className="grid grid-cols-4 gap-2">
            {POSITIONS.map((value) => (
              <OptionButton
                key={value}
                stacked
                selected={position === value}
                onClick={() => setAppearance({ ...appearance, sidebarPosition: value })}
              >
                <LayoutGlyph position={value} />
                {t(`preferences.sidebarPositions.${value}`)}
              </OptionButton>
            ))}
          </div>
        </SettingGroup>
      </SettingGroups>
      <p className="text-app-muted mt-4 flex items-start gap-2 text-xs">
        <Info size={14} className="mt-px shrink-0" aria-hidden="true" />
        {t('preferences.sidebarPositionHint')}
      </p>
    </SettingsCard>
  )
}
