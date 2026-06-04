import { useMemo } from 'react'
import { DataTable } from '../../components/ui/DataTable'
import { SectionCard } from '../../components/ui/SectionCard'
import { TrendChart } from '../../components/ui/TrendChart'
import { formatCurrency, formatDateLong, formatMonthLong } from '../../lib/formatters'
import { normalizeMonthlyBill } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'

export function ReportsPage({
  dataVersion,
  db,
  monthlyDetail,
  monthlyFinanceSeries,
  selectedMonthKey,
  selectedYear,
  setSelectedMonthKey,
  setSelectedYear,
}) {
  const selectedMonth = useMemo(() => Number(selectedMonthKey.split('-')[1]), [selectedMonthKey])
  const reportBillsTable = usePaginatedCollection({
    endpoint: '/monthly-bills',
    extraParams: {
      bill_year: selectedYear,
      bill_month: selectedMonth,
      with: 'house,resident,details.feeType',
    },
    initialSortBy: 'house_number',
    initialSortDirection: 'asc',
    mapItem: normalizeMonthlyBill,
    refreshKey: dataVersion + Number(selectedMonthKey.replace('-', '')),
  })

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
        <div className="toolbar">
          <input
            className="search-input"
            type="search"
            value={reportBillsTable.search}
            placeholder="Cari tagihan report..."
            onChange={(event) => reportBillsTable.setSearch(event.target.value)}
          />
        </div>
        <DataTable
          columns={[
            { key: 'houseNumber', label: 'Rumah', sortKey: 'house_number' },
            { key: 'residentName', label: 'Kepala keluarga', sortKey: 'resident_name' },
            { key: 'statusLabel', label: 'Status', sortKey: 'status' },
            { key: 'totalAmount', label: 'Total', sortKey: 'total_amount', render: (row) => formatCurrency(row.totalAmount) },
            { key: 'paidAmount', label: 'Terbayar', sortKey: 'paid_amount', render: (row) => formatCurrency(row.paidAmount) },
            { key: 'remainingAmount', label: 'Sisa', sortKey: 'remaining_amount', render: (row) => formatCurrency(row.remainingAmount) },
          ]}
          rows={reportBillsTable.rows}
          onSort={reportBillsTable.handleSort}
          sortBy={reportBillsTable.sortBy}
          sortDirection={reportBillsTable.sortDirection}
        />
        <div className="pagination">
          <div className="pagination__meta">
            Halaman {reportBillsTable.meta.currentPage} dari {reportBillsTable.meta.lastPage} · Total {reportBillsTable.meta.total}
          </div>
          <div className="pagination__actions">
            <select
              className="select-control pagination__select"
              value={reportBillsTable.meta.perPage}
              onChange={(event) => reportBillsTable.setPerPage(Number(event.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <button
              type="button"
              className="button button--subtle"
              disabled={reportBillsTable.meta.currentPage <= 1}
              onClick={() => reportBillsTable.setPage(reportBillsTable.meta.currentPage - 1)}
            >
              Prev
            </button>
            <button
              type="button"
              className="button button--subtle"
              disabled={reportBillsTable.meta.currentPage >= reportBillsTable.meta.lastPage}
              onClick={() => reportBillsTable.setPage(reportBillsTable.meta.currentPage + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}
