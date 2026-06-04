import { formatCurrency, formatMonthShort } from '../../lib/formatters'

function buildPath(values, width, height, minValue, maxValue) {
  if (values.length === 0) {
    return ''
  }

  const range = Math.max(maxValue - minValue, 1)
  return values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * width
      const y = height - ((value - minValue) / range) * height
      return `${index === 0 ? 'M' : 'L'} ${x},${y}`
    })
    .join(' ')
}

export function TrendChart({ series }) {
  const width = 720
  const height = 200
  const incomeValues = series.map((item) => item.income)
  const expenseValues = series.map((item) => item.expense)
  const balanceValues = series.map((item) => item.balance)
  const allValues = [...incomeValues, ...expenseValues, ...balanceValues]
  const minValue = Math.min(...allValues, 0)
  const maxValue = Math.max(...allValues, 1)

  const incomePath = buildPath(incomeValues, width, height, minValue, maxValue)
  const expensePath = buildPath(expenseValues, width, height, minValue, maxValue)
  const balancePath = buildPath(balanceValues, width, height, minValue, maxValue)
  const range = Math.max(maxValue - minValue, 1)
  const zeroLine = height - ((0 - minValue) / range) * height

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${width} 250`} role="img" aria-label="Grafik pemasukan dan pengeluaran">
        {[0.25, 0.5, 0.75, 1].map((factor) => (
          <line
            key={factor}
            x1="0"
            x2={width}
            y1={height * factor}
            y2={height * factor}
            stroke="rgba(16, 47, 42, 0.08)"
            strokeDasharray="5 8"
          />
        ))}

        <line
          x1="0"
          x2={width}
          y1={zeroLine}
          y2={zeroLine}
          stroke="rgba(16, 47, 42, 0.18)"
        />

        <path d={incomePath} fill="none" stroke="#0d6e68" strokeWidth="4" strokeLinecap="round" />
        <path d={expensePath} fill="none" stroke="#b6652d" strokeWidth="4" strokeLinecap="round" />
        <path d={balancePath} fill="none" stroke="#18312d" strokeWidth="4" strokeLinecap="round" />

        {series.map((item, index) => {
          const x = (index / Math.max(series.length - 1, 1)) * width
          return (
            <g key={item.monthKey}>
              <text x={x} y="236" textAnchor="middle" fill="#65736f" fontSize="12">
                {formatMonthShort(item.monthKey)}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="chart__legend">
        <span className="legend-pill" style={{ '--legend-color': '#0d6e68' }}>
          Pemasukan {formatCurrency(incomeValues.reduce((sum, value) => sum + value, 0))}
        </span>
        <span className="legend-pill" style={{ '--legend-color': '#b6652d' }}>
          Pengeluaran {formatCurrency(expenseValues.reduce((sum, value) => sum + value, 0))}
        </span>
        <span className="legend-pill" style={{ '--legend-color': '#18312d' }}>
          Saldo {formatCurrency(balanceValues[balanceValues.length - 1] ?? 0)}
        </span>
      </div>
    </div>
  )
}
