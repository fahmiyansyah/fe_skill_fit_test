const toneByStatus = {
  active: 'success',
  occupied: 'success',
  paid: 'success',
  lunas: 'success',
  married: 'info',
  inactive: 'danger',
  vacant: 'warning',
  unpaid: 'danger',
  partial: 'warning',
  temporary: 'warning',
  contract: 'warning',
  permanent: 'info',
}

export function StatusBadge({ children, status }) {
  const normalizedStatus = String(status || '')
    .trim()
    .toLowerCase()
  const tone = toneByStatus[normalizedStatus] ?? 'info'

  return <span className={`badge badge--${tone}`}>{children}</span>
}
