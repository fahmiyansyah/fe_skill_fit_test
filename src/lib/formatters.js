export function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

export function formatDateLong(value) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
  }).format(new Date(value))
}

export function formatMonthYearLabel(year, month) {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1))
}

export function buildMonthKey(year, month) {
  return `${year}-${String(month).padStart(2, '0')}`
}

export function getMonthKeyFromDate(dateString) {
  return dateString.slice(0, 7)
}

export function parseMonthKey(monthKey) {
  const [year, month] = monthKey.split('-').map(Number)
  return { year, month }
}

export function formatMonthShort(monthKey) {
  const { year, month } = parseMonthKey(monthKey)
  return new Intl.DateTimeFormat('id-ID', {
    month: 'short',
  }).format(new Date(year, month - 1, 1))
}

export function formatMonthLong(monthKey) {
  const { year, month } = parseMonthKey(monthKey)
  return formatMonthYearLabel(year, month)
}

export function isDateWithinRange({ endDate, month, startDate, year }) {
  const currentDate = new Date(year, month - 1, 1)
  const start = new Date(startDate)
  const end = endDate ? new Date(endDate) : null

  return currentDate >= new Date(start.getFullYear(), start.getMonth(), 1) &&
    (!end || currentDate <= new Date(end.getFullYear(), end.getMonth(), 1))
}
