import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DormRegistrationStep } from '../../../common/types'

interface StepConfig {
  step: DormRegistrationStep
  labelKey: string
}

const STEPS: StepConfig[] = [
  { step: 1, labelKey: 'dormRegistration.steps.building' },
  { step: 2, labelKey: 'dormRegistration.steps.floor' },
  { step: 3, labelKey: 'dormRegistration.steps.room' },
  { step: 4, labelKey: 'dormRegistration.steps.bed' },
  { step: 5, labelKey: 'dormRegistration.steps.confirm' },
]

interface RegistrationStepperProps {
  currentStep: DormRegistrationStep
}

export function RegistrationStepper({ currentStep }: RegistrationStepperProps) {
  const { t } = useTranslation()

  return (
    <div className="bg-surface rounded-xl border border-app-border p-5 shadow-sm">
      <div className="relative flex items-start justify-between">
        {/* Connector lines */}
        {STEPS.slice(0, -1).map((_, idx) => (
          <div
            key={`line-${idx}`}
            className="absolute top-5 h-0.5"
            style={{
              left: `calc(${(idx + 0.5) * (100 / STEPS.length)}% + 4px)`,
              width: `calc(${100 / STEPS.length}% - 8px)`,
            }}
          >
            <div
              className={`h-full w-full rounded-full transition-colors ${
                idx + 1 < currentStep ? 'bg-primary' : 'bg-app-border'
              }`}
            />
          </div>
        ))}

        {STEPS.map(({ step, labelKey }) => {
          const isCompleted = step < currentStep
          const isCurrent = step === currentStep
          const isPending = step > currentStep

          return (
            <div key={step} className="z-10 flex flex-1 flex-col items-center">
              {/* Circle */}
              <div className="pb-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                    isCompleted
                      ? 'bg-primary text-on-primary ring-2 ring-white shadow-sm'
                      : isCurrent
                        ? 'bg-primary text-on-primary ring-2 ring-white shadow-sm shadow-primary/20'
                        : 'bg-app-border text-app-muted ring-2 ring-white'
                  }`}
                >
                  {isCompleted ? <Check size={16} strokeWidth={3} /> : step}
                </div>
              </div>

              {/* Label */}
              <p
                className={`text-center text-sm font-semibold leading-tight ${
                  isPending ? 'text-app-muted' : 'text-app'
                }`}
              >
                {t(labelKey)}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
