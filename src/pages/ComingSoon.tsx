import { useTranslation } from 'react-i18next'

export function ComingSoon({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-md px-4 py-10 text-center">
      <h1 className="mb-2 text-xl font-semibold text-jci-blue-900">{t(titleKey)}</h1>
      <p className="text-jci-blue-700">{t('comingSoon.body')}</p>
    </div>
  )
}
