export default function AlertBanner({ alert }) {
  const isError = alert.severity === 'error'

  return (
    <div
      className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
        isError
          ? 'bg-red-50 text-red-700 border border-red-200'
          : 'bg-amber-50 text-amber-700 border border-amber-200'
      }`}
    >
      <span>{isError ? '🔥' : '⚠️'}</span>
      <span className="text-xs leading-relaxed">{alert.message}</span>
    </div>
  )
}
