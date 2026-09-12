import { useTranslation } from 'react-i18next'
import type { DormRegistrationStep } from '../../../common/types'

interface StepConfig {
  step: DormRegistrationStep
  labelKey: string
  descriptionKey: string
}

const STEPS: StepConfig[] = [
  {
    step: 1,
    labelKey: 'dormRegistration.steps.building',
    descriptionKey: 'dormRegistration.stepDescriptions.building',
  },
  {
    step: 2,
    labelKey: 'dormRegistration.steps.floor',
    descriptionKey: 'dormRegistration.stepDescriptions.floor',
  },
  {
    step: 3,
    labelKey: 'dormRegistration.steps.room',
    descriptionKey: 'dormRegistration.stepDescriptions.room',
  },
  {
    step: 4,
    labelKey: 'dormRegistration.steps.bed',
    descriptionKey: 'dormRegistration.stepDescriptions.bed',
  },
  {
    step: 5,
    labelKey: 'dormRegistration.steps.confirm',
    descriptionKey: 'dormRegistration.stepDescriptions.confirm',
  },
]

interface RegistrationStepperProps {
  currentStep: DormRegistrationStep
}

export function RegistrationStepper({ currentStep }: RegistrationStepperProps) {
  const { t } = useTranslation()
  const progress = ((currentStep - 1) / (STEPS.length - 1)) * 100

  return (
    <div className="border-app-border bg-surface rounded-xl border px-3 py-3 shadow-sm sm:px-5 sm:py-4">
      <div className="flex">
        {STEPS.map(({ step, labelKey }) => (
          <p
            key={step}
            className="text-primary flex-1 px-0.5 text-center text-[11px] leading-tight font-semibold sm:text-sm"
          >
            {t(labelKey)}
          </p>
        ))}
      </div>

      <div className="relative mt-3 flex items-center">
        <div className="bg-app-border absolute right-[10%] left-[10%] h-0.5">
          <div
            className="bg-primary h-full transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        {STEPS.map(({ step }) => {
          const active = step <= currentStep
          return (
            <div key={step} className="relative z-10 flex flex-1 justify-center">
              <span
                className={`ring-surface grid h-7 w-7 place-items-center rounded-full text-[13px] font-semibold ring-2 transition-colors sm:h-9 sm:w-9 sm:text-sm ${
                  active ? 'bg-primary text-on-primary' : 'bg-app-border text-primary'
                }`}
              >
                {step}
              </span>
            </div>
          )
        })}
      </div>

      <div className="mt-2 hidden sm:flex">
        {STEPS.map(({ step, descriptionKey }) => (
          <p
            key={step}
            className="text-app-muted flex-1 px-2 text-center text-[13px] leading-tight"
          >
            {t(descriptionKey)}
          </p>
        ))}
      </div>
    </div>
  )
}
