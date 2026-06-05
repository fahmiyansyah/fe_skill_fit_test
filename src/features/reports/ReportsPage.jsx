import { useEffect, useMemo } from 'react'
import { DataTable } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { SearchableSelect } from '../../components/ui/SearchableSelect'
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
  const today = new Date()
  const currentMonthKey = `${selectedYear}-${String(
    today.getFullYear() === selectedYear ? today.getMonth() + 1 : 1,
  ).padStart(2, '0')}`

  const effectiveMonthKey = useMemo(() => {
    if (selectedMonthKey) {
      return selectedMonthKey
    }

    const matchingCurrentMonth = monthlyFinanceSeries.find((item) => item.monthKey === currentMonthKey)

    if (matchingCurrentMonth) {
      return matchingCurrentMonth.monthKey
    }

    return monthlyFinanceSeries[0]?.monthKey ?? currentMonthKey
  }, [currentMonthKey, monthlyFinanceSeries, selectedMonthKey])

  const selectedMonth = useMemo(() => Number(effectiveMonthKey.split('-')[1] ?? 1), [effectiveMonthKey])

  useEffect(() => {
    if (!selectedMonthKey && effectiveMonthKey) {
      setSelectedMonthKey(effectiveMonthKey)
    }
  }, [effectiveMonthKey, selectedMonthKey, setSelectedMonthKey])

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
    refreshKey: dataVersion + Number(effectiveMonthKey.replace('-', '')),
  })

  if (monthlyFinanceSeries.length === 0) {
    return (
      <div className="page">
        <SectionCard title="Laporan dan analitik">
          <EmptyState
            title="Belum ada data laporan"
            description="Generate tagihan dan catat pembayaran atau pengeluaran dulu agar summary serta detail bulanan bisa tampil."
          />
        </SectionCard>
      </div>
    )
  }

  return (
    <div className="page">
      <section className="section-card">
        <div className="section-card__header">
          <div>
            <h2 className="section-card__title">Laporan dan analitik</h2>
            <p className="section-card__description">
              Laporan keuangan bulanan untuk operasional dan pengambilan keputusan. Data diambil dari catatan pemasukan dan pengeluaran yang sudah tercatat pada bulan yang dipilih.
            </p>
          </div>
          <div className="chip-row">
            <label className="chip">
              Tahun
              <SearchableSelect
                value={selectedYear}
                options={[
                  { value: 2026, label: '2026' },
                  { value: 2025, label: '2025' },
                ]}
                onChange={(nextValue) => setSelectedYear(Number(nextValue))}
                searchPlaceholder="Cari tahun..."
              />
            </label>
            <label className="chip">
              Bulan
              <SearchableSelect
                value={effectiveMonthKey}
                options={monthlyFinanceSeries.map((item) => ({
                  value: item.monthKey,
                  label: formatMonthLong(item.monthKey),
                }))}
                onChange={setSelectedMonthKey}
                searchPlaceholder="Cari bulan..."
              />
            </label>
          </div>
        </div>
      </section>

      <SectionCard title="Grafik cashflow 1 tahun" description="Pemasukan, pengeluaran, dan saldo berjalan.">
        <TrendChart series={monthlyFinanceSeries} />
      </SectionCard>

      <div className="grid-two">
        <SectionCard title={`Pemasukan ${formatMonthLong(effectiveMonthKey)}`} description={`Total ${formatCurrency(monthlyDetail.totalIncome)}`}>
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

        <SectionCard title={`Pengeluaran ${formatMonthLong(effectiveMonthKey)}`} description={`Total ${formatCurrency(monthlyDetail.totalExpense)}`}>
          <div className="list">
            {monthlyDetail.expenseEntries.map((entry) => (
              <article key={entry.id} className="list-item">
                <div className="split-line">
                  <div>
                    <h3 className="list-item__title">{entry.categoryName || 'Pengeluaran'}</h3>
                    <div className="list-item__meta">
                      {entry.description || 'Tanpa keterangan'} · {formatDateLong(entry.expenseDate)}
                    </div>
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
            <SearchableSelect
              className="pagination__select"
              value={reportBillsTable.meta.perPage}
              options={[
                { value: 10, label: '10' },
                { value: 25, label: '25' },
                { value: 50, label: '50' },
              ]}
              onChange={(nextValue) => reportBillsTable.setPerPage(Number(nextValue))}
              searchPlaceholder="Cari jumlah data..."
            />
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
