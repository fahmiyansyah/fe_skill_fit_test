import { DataTable } from '../../components/ui/DataTable'
import { SectionCard } from '../../components/ui/SectionCard'
import { TrendChart } from '../../components/ui/TrendChart'
import { formatCurrency, formatDateLong, formatMonthLong } from '../../lib/formatters'

export function ReportsPage({
  db,
  monthlyDetail,
  monthlyFinanceSeries,
  selectedMonthKey,
  selectedYear,
  setSelectedMonthKey,
  setSelectedYear,
}) {
  return (
    <div className="page">
      <section className="section-card">
        <div className="section-card__header">
          <div>
            <h2 className="section-card__title">Laporan dan analitik</h2>
            <p className="section-card__description">
              Grafik 1 tahun dan detail per bulan sudah disiapkan dari data transaksi sehingga nanti tinggal diganti source API.
            </p>
          </div>
          <div className="chip-row">
            <label className="chip">
              Tahun
              <select
                className="select-control"
                value={selectedYear}
                onChange={(event) => setSelectedYear(Number(event.target.value))}
              >
                <option value={2026}>2026</option>
                <option value={2025}>2025</option>
              </select>
            </label>
            <label className="chip">
              Bulan
              <select
                className="select-control"
                value={selectedMonthKey}
                onChange={(event) => setSelectedMonthKey(event.target.value)}
              >
                {monthlyFinanceSeries.map((item) => (
                  <option key={item.monthKey} value={item.monthKey}>
                    {formatMonthLong(item.monthKey)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      <SectionCard title="Grafik cashflow 1 tahun" description="Pemasukan, pengeluaran, dan saldo berjalan.">
        <TrendChart series={monthlyFinanceSeries} />
      </SectionCard>

      <div className="grid-two">
        <SectionCard title={`Pemasukan ${formatMonthLong(selectedMonthKey)}`} description={`Total ${formatCurrency(monthlyDetail.totalIncome)}`}>
          <div className="list">
            {monthlyDetail.incomeEntries.map((entry) => {
              const resident = db.residents.find((item) => item.id === entry.residentId)
              const house = db.houses.find((item) => item.id === entry.houseId)
              return (
                <article key={entry.id} className="list-item">
                  <div className="split-line">
                    <div>
                      <h3 className="list-item__title">{house?.houseNumber} - {resident?.fullName}</h3>
                      <div className="list-item__meta">{formatDateLong(entry.paymentDate)} · {entry.paymentMethod}</div>
                    </div>
                    <strong>{formatCurrency(entry.totalPaid)}</strong>
                  </div>
                </article>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard title={`Pengeluaran ${formatMonthLong(selectedMonthKey)}`} description={`Total ${formatCurrency(monthlyDetail.totalExpense)}`}>
          <div className="list">
            {monthlyDetail.expenseEntries.map((entry) => (
              <article key={entry.id} className="list-item">
                <div className="split-line">
                  <div>
                    <h3 className="list-item__title">{entry.description}</h3>
                    <div className="list-item__meta">{formatDateLong(entry.expenseDate)} · {entry.attachment}</div>
                  </div>
                  <strong>{formatCurrency(entry.amount)}</strong>
                </div>
              </article>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Detail tagihan bulan terpilih" description="Bisa dijadikan report operasional atau export table nanti.">
        <DataTable
          columns={[
            { key: 'houseNumber', label: 'Rumah' },
            { key: 'residentName', label: 'Kepala keluarga' },
            { key: 'statusLabel', label: 'Status' },
            { key: 'totalAmount', label: 'Total', render: (row) => formatCurrency(row.totalAmount) },
            { key: 'paidAmount', label: 'Terbayar', render: (row) => formatCurrency(row.paidAmount) },
            { key: 'remainingAmount', label: 'Sisa', render: (row) => formatCurrency(row.remainingAmount) },
          ]}
          rows={monthlyDetail.bills}
        />
      </SectionCard>
    </div>
  )
}
