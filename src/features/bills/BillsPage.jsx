import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DataTable } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { SearchableSelect } from '../../components/ui/SearchableSelect'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatMonthLong } from '../../lib/formatters'
import { normalizeMonthlyBill } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'

export function BillsPage({
  dataVersion,
  generateAllBills,
  isLoading,
  openPaymentForBill,
  selectedMonthKey,
  selectedYear,
  setSelectedMonthKey,
  setSelectedYear,
}) {
  const [selectedBillId, setSelectedBillId] = useState(null)
  const navigate = useNavigate()

  const monthOptions = useMemo(() => {
    const options = Array.from({ length: 12 }, (_, index) => {
      const month = String(index + 1).padStart(2, '0')
      return `${selectedYear}-${month}`
    })

    return options
  }, [selectedYear])

  const { month } = useMemo(() => {
    if (!selectedMonthKey) {
      return { month: null }
    }
    const [, monthValue] = selectedMonthKey.split('-')
    return { month: Number(monthValue) }
  }, [selectedMonthKey])

  const billsTable = usePaginatedCollection({
    endpoint: '/monthly-bills',
    extraParams: {
      bill_year: selectedYear,
      ...(month ? { bill_month: month } : {}),
      with: 'house,resident,details.feeType',
    },
    initialSortBy: 'bill_month',
    initialSortDirection: 'asc',
    mapItem: normalizeMonthlyBill,
    refreshKey: dataVersion + Number(selectedMonthKey.replace('-', '') || selectedYear),
  })

  const selectedBill = billsTable.rows.find((bill) => bill.id === selectedBillId) ?? null

  return (
    <div className="page">
      <SectionCard
        title="Tagihan Bulanan"
        description="Generate tagihan dari awal aktif kepala keluarga sampai bulan berjalan, lalu kelola pembayarannya."
        actions={(
          <button
            type="button"
            className="button button--primary"
            disabled={isLoading}
            onClick={() => generateAllBills()}
          >
            Generate Semua Tagihan
          </button>
        )}
      >
      </SectionCard>

      <div className="toolbar">
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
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
            Bulan (Filter)
            <SearchableSelect
              allowEmpty
              value={selectedMonthKey}
              options={monthOptions.map((monthKey) => ({
                value: monthKey,
                label: formatMonthLong(monthKey),
              }))}
              onChange={setSelectedMonthKey}
              emptyLabel="Semua bulan"
              placeholder="Semua bulan"
              searchPlaceholder="Cari bulan..."
            />
          </label>
        </div>
      </div>

      <SectionCard title={`Daftar tagihan ${selectedMonthKey ? formatMonthLong(selectedMonthKey) : `tahun ${selectedYear}`}`}>
        <div className="toolbar">
          <input
            className="search-input"
            type="search"
            value={billsTable.search}
            placeholder="Cari tagihan..."
            onChange={(event) => billsTable.setSearch(event.target.value)}
          />
        </div>
        {billsTable.rows.length > 0 ? (
          <>
            <DataTable
              columns={[
                { key: 'billLabel', label: 'Periode', sortKey: 'bill_month' },
                { key: 'houseNumber', label: 'Rumah', sortKey: 'house_number' },
                { key: 'residentName', label: 'Kepala keluarga', sortKey: 'resident_name' },
                { key: 'totalAmount', label: 'Total', sortKey: 'total_amount', render: (row) => formatCurrency(row.totalAmount) },
                { key: 'paidAmount', label: 'Terbayar', sortKey: 'paid_amount', render: (row) => formatCurrency(row.paidAmount) },
                { key: 'remainingAmount', label: 'Sisa', sortKey: 'remaining_amount', render: (row) => formatCurrency(row.remainingAmount) },
                {
                  key: 'status',
                  label: 'Status',
                  sortKey: 'status',
                  render: (row) => <StatusBadge status={row.status}>{row.statusLabel}</StatusBadge>,
                },
                {
                  key: 'actions',
                  label: 'Aksi',
                  render: (row) => (
                    <button
                      type="button"
                      className="button button--ghost"
                      disabled={row.status === 'paid'}
                      onClick={(event) => {
                        event.stopPropagation()
                        openPaymentForBill(row)
                        navigate('/payments')
                      }}
                    >
                      Bayar
                    </button>
                  ),
                },
              ]}
              rows={billsTable.rows}
              selectedId={selectedBillId}
              onSort={billsTable.handleSort}
              onRowClick={(row) => setSelectedBillId(row.id)}
              sortBy={billsTable.sortBy}
              sortDirection={billsTable.sortDirection}
            />
            <div className="pagination">
              <div className="pagination__meta">
                Halaman {billsTable.meta.currentPage} dari {billsTable.meta.lastPage} · Total {billsTable.meta.total}
              </div>
              <div className="pagination__actions">
                <SearchableSelect
                  className="pagination__select"
                  value={billsTable.meta.perPage}
                  options={[
                    { value: 10, label: '10' },
                    { value: 25, label: '25' },
                    { value: 50, label: '50' },
                  ]}
                  onChange={(nextValue) => billsTable.setPerPage(Number(nextValue))}
                  searchPlaceholder="Cari jumlah data..."
                />
                <button
                  type="button"
                  className="button button--subtle"
                  disabled={billsTable.meta.currentPage <= 1}
                  onClick={() => billsTable.setPage(billsTable.meta.currentPage - 1)}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="button button--subtle"
                  disabled={billsTable.meta.currentPage >= billsTable.meta.lastPage}
                  onClick={() => billsTable.setPage(billsTable.meta.currentPage + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            title="Tagihan belum tersedia"
            description="Klik generate semua tagihan untuk membuat tagihan bulanan atas kepala keluarga aktif."
          />
        )}
      </SectionCard>

      {selectedBill ? (
        <SectionCard title="Detail tagihan">
          <div className="detail-grid">
            <DetailItem label="Rumah" value={selectedBill.houseNumber} />
            <DetailItem label="Kepala keluarga" value={selectedBill.residentName} />
            <DetailItem label="Periode" value={selectedBill.billLabel} />
            <DetailItem label="Status" value={selectedBill.statusLabel} />
          </div>
          <div className="list">
            {selectedBill.details.map((detail) => (
              <article key={detail.id} className="list-item">
                <div className="split-line">
                  <div>
                    <h3 className="list-item__title">{detail.feeTypeName}</h3>
                    <div className="list-item__meta">{detail.statusLabel}</div>
                  </div>
                  <strong>{formatCurrency(detail.remainingAmount)}</strong>
                </div>
              </article>
            ))}
          </div>
        </SectionCard>
      ) : null}
    </div>
  )
}

function DetailItem({ label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-item__label">{label}</span>
      <strong className="detail-item__value">{value}</strong>
    </div>
  )
}
