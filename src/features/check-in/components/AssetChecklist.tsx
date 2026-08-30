import { AlertCircle, CheckCircle2, ImagePlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { HandoverAsset } from '../../../common/types/check-in.type'

interface AssetChecklistProps {
  assets: HandoverAsset[]
  onUpdateAssetStatus: (id: string, status: 'ok' | 'issue') => void
  issueDescription: string
  onChangeIssueDescription: (desc: string) => void
}

export function AssetChecklist({
  assets,
  onUpdateAssetStatus,
  issueDescription,
  onChangeIssueDescription,
}: AssetChecklistProps) {
  const { t } = useTranslation()

  const hasAnyIssue = assets.some((a) => a.status === 'issue')

  return (
    <div className="flex flex-col gap-4">
      {/* List of assets */}
      <div className="flex flex-col gap-2 rounded-xl border border-app-border bg-surface p-4 shadow-sm">
        <h3 className="text-app mb-2 text-sm font-semibold">{t('checkIn.assetVerification')}</h3>

        <div className="flex flex-col gap-3">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className={`flex items-center justify-between rounded-lg border p-3 transition-colors ${
                asset.status === 'ok'
                  ? 'border-success/30 bg-success/5'
                  : asset.status === 'issue'
                    ? 'border-danger/30 bg-danger/5'
                    : 'border-app-border bg-surface-muted'
              }`}
            >
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-app">{asset.name}</span>
                <span className="text-app-muted text-[13px]">{asset.category}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateAssetStatus(asset.id, 'ok')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    asset.status === 'ok'
                      ? 'bg-success text-on-primary'
                      : 'border border-app-border bg-surface text-app-muted hover:bg-success/10 hover:text-success hover:border-success/30'
                  }`}
                >
                  <CheckCircle2 size={14} />
                  {t('checkIn.assetOk')}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateAssetStatus(asset.id, 'issue')}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    asset.status === 'issue'
                      ? 'bg-danger text-on-primary'
                      : 'border border-app-border bg-surface text-app-muted hover:bg-danger/10 hover:text-danger hover:border-danger/30'
                  }`}
                >
                  <AlertCircle size={14} />
                  {t('checkIn.assetIssue')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Report issue section */}
      {hasAnyIssue && (
        <div className="animate-in fade-in slide-in-from-top-2 flex flex-col gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4">
          <div className="flex items-center gap-2 text-warning">
            <AlertCircle size={18} />
            <h4 className="text-sm font-semibold">{t('checkIn.reportIssue')}</h4>
          </div>
          <p className="text-warning/80 text-[13px]">{t('checkIn.reportIssueDesc')}</p>
          <textarea
            value={issueDescription}
            onChange={(e) => onChangeIssueDescription(e.target.value)}
            placeholder={t('checkIn.issuePlaceholder')}
            className="min-h-[100px] w-full resize-none rounded-lg border border-warning/20 bg-surface p-3 text-sm text-app outline-none focus:border-warning focus:ring-1 focus:ring-warning"
          />
          <button
            type="button"
            className="flex w-fit items-center gap-2 rounded-lg border border-warning/30 bg-surface px-4 py-2 text-sm font-medium text-warning transition-colors hover:bg-warning/10"
          >
            <ImagePlus size={16} />
            {t('checkIn.uploadEvidence')}
          </button>
        </div>
      )}
    </div>
  )
}
