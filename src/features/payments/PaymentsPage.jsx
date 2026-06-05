import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { SearchableSelect } from '../../components/ui/SearchableSelect'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'
import { normalizeMonthlyBill, normalizePayment } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'
import { error, success } from '../../lib/notifications'

function normalizeHeadOfFamily(item) {
  return {
    id: item.id,
    houseId: item.house_id,
    houseNumber: item.house?.house_number ?? '-',
    residentId: item.resident_id,
    residentName: item.resident?.full_name ?? '-',
  }
}

export function PaymentsPage({ dataVersion, paymentDraft, recordPayment }) {
  const [mode, setMode] = useState(paymentDraft ? 'create' : 'table')
  const [selectedPaymentId, setSelectedPaymentId] = useState(null)
  const [selectedResidentId, setSelectedResidentId] = useState(
    paymentDraft?.residentId ?? '',
  )
  const [selectedBillIds, setSelectedBillIds] = useState(paymentDraft?.billIds ?? [])
  const [annualPayment, setAnnualPayment] = useState(Boolean(paymentDraft?.annualPayment))
  const [paymentForm, setPaymentForm] = useState({
    paymentDate: '2026-06-04',
    paymentMethod: 'Transfer',
    notes: '',
  })

  const paymentsTable = usePaginatedCollection({
    endpoint: '/payments',
    extraParams: { with: 'resident,house,paymentDetails.monthlyBill,paymentDetails.monthlyBillDetail.feeType' },
    initialSortBy: 'payment_date',
    initialSortDirection: 'desc',
    mapItem: normalizePayment,
    refreshKey: dataVersion,
  })

  const headOfFamiliesTable = usePaginatedCollection({
    endpoint: '/custom/payments/head-of-families',
    initialSortBy: 'id',
    initialSortDirection: 'desc',
    mapItem: normalizeHeadOfFamily,
    refreshKey: dataVersion,
  })

  const selectedHeadOfFamily = useMemo(
    () => headOfFamiliesTable.rows.find((item) => String(item.residentId) === selectedResidentId) ?? null,
    [headOfFamiliesTable.rows, selectedResidentId],
  )

  const paymentBillsTable = usePaginatedCollection({
    endpoint: '/custom/payments/bills',
    extraParams: {
      ...(selectedResidentId ? { resident_id: selectedResidentId } : {}),
      ...(selectedHeadOfFamily?.houseId ? { house_id: selectedHeadOfFamily.houseId } : {}),
    },
    initialPerPage: paymentDraft ? 100 : 10,
    initialSortBy: 'bill_year',
    initialSortDirection: 'asc',
    mapItem: normalizeMonthlyBill,
    refreshKey: `${dataVersion}-${selectedResidentId}-${selectedHeadOfFamily?.houseId ?? ''}`,
  })

  const selectedPayment = paymentsTable.rows.find((item) => item.id === selectedPaymentId) ?? null
  const residentOutstandingBills = paymentBillsTable.rows

  const selectedTotal = residentOutstandingBills
    .filter((item) => selectedBillIds.includes(String(item.id)))
    .reduce((total, item) => total + item.remainingAmount, 0)

  useEffect(() => {
    if (!selectedResidentId && headOfFamiliesTable.rows.length > 0) {
      setSelectedResidentId(String(headOfFamiliesTable.rows[0].residentId))
    }
  }, [headOfFamiliesTable.rows, selectedResidentId])

  useEffect(() => {
    if (!paymentDraft) {
      return
    }

    setMode('create')
    setSelectedResidentId(paymentDraft.residentId ?? '')
    setSelectedBillIds(paymentDraft.billIds ?? [])
    setAnnualPayment(Boolean(paymentDraft.annualPayment))
  }, [paymentDraft])

  useEffect(() => {
    if (paymentBillsTable.isLoading && residentOutstandingBills.length === 0) {
      return
    }

    setSelectedBillIds((current) =>
      current.filter((item) => residentOutstandingBills.some((bill) => String(bill.id) === item)),
    )
  }, [paymentBillsTable.isLoading, residentOutstandingBills])

  useEffect(() => {
    if (!paymentDraft || residentOutstandingBills.length === 0) {
      return
    }

    const draftBillIds = (paymentDraft.billIds ?? []).filter((item) =>
      residentOutstandingBills.some((bill) => String(bill.id) === String(item)),
    )

    if (draftBillIds.length === 0) {
      return
    }

    setSelectedBillIds((current) => Array.from(new Set([...current, ...draftBillIds.map(String)])))
  }, [paymentDraft, residentOutstandingBills])

  function toggleBill(billId) {
    setSelectedBillIds((current) =>
      current.includes(String(billId))
        ? current.filter((item) => item !== String(billId))
        : [...current, String(billId)],
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const submitBillIds = annualPayment
      ? (selectedBillIds.length > 0
        ? selectedBillIds
        : (residentOutstandingBills[0] ? [String(residentOutstandingBills[0].id)] : []))
      : selectedBillIds

    if (!annualPayment && submitBillIds.length === 0) {
      error('Pilih minimal satu tagihan untuk diproses.')
      return
    }

    if (!selectedHeadOfFamily) {
      error('Pilih kepala keluarga terlebih dahulu.')
      return
    }

    try {
      await recordPayment({
        ...paymentForm,
        annualPayment,
        billIds: submitBillIds,
        residentId: selectedHeadOfFamily.residentId,
        houseId: selectedHeadOfFamily.houseId,
      })
      success('Pembayaran berhasil disimpan')
      setSelectedPaymentId(null)
      setSelectedBillIds([])
      setAnnualPayment(false)
      setPaymentForm({ paymentDate: '2026-06-04', paymentMethod: 'Transfer', notes: '' })
      setMode('table')
    } catch (err) {
      error(err.message || 'Gagal menyimpan pembayaran')
    }
  }

  return (
    <div className="page">
      <section className="section-card">
        <div className="section-card__header">
          <div>
            <h2 className="section-card__title">Pembayaran</h2>
            <p className="section-card__description">Landing fitur menampilkan tabel transaksi pembayaran.</p>
          </div>
          <div className="toolbar__actions">
            {mode !== 'table' ? (
              <button type="button" className="button button--subtle" onClick={() => setMode('table')}>
                Kembali
              </button>
            ) : null}
            <button type="button" className="button button--primary" onClick={() => setMode('create')}>
              Tambah
            </button>
          </div>
        </div>
      </section>

      {mode === 'table' ? (
        <SectionCard title="Daftar pembayaran">
          <div className="toolbar">
            <input
              className="search-input"
              type="search"
              value={paymentsTable.search}
              placeholder="Cari pembayaran..."
              onChange={(event) => paymentsTable.setSearch(event.target.value)}
            />
          </div>
          <DataTable
            columns={[
              { key: 'paymentDate', label: 'Tanggal', sortKey: 'payment_date', render: (row) => formatDateLong(row.paymentDate) },
              { key: 'houseNumber', label: 'Rumah', sortKey: 'house_number' },
              { key: 'residentName', label: 'Penghuni', sortKey: 'resident_name' },
              { key: 'paymentMethod', label: 'Metode', sortKey: 'payment_method' },
              { key: 'totalPaid', label: 'Total', sortKey: 'total_paid', render: (row) => formatCurrency(row.totalPaid) },
            ]}
            rows={paymentsTable.rows}
            selectedId={selectedPaymentId}
            onSort={paymentsTable.handleSort}
            onRowClick={(row) => {
              setSelectedPaymentId(row.id)
              setMode('view')
            }}
            sortBy={paymentsTable.sortBy}
            sortDirection={paymentsTable.sortDirection}
          />
          <div className="pagination">
            <div className="pagination__meta">
              Halaman {paymentsTable.meta.currentPage} dari {paymentsTable.meta.lastPage} · Total {paymentsTable.meta.total}
            </div>
              <div className="pagination__actions">
              <SearchableSelect
                className="pagination__select"
                value={paymentsTable.meta.perPage}
                options={[
                  { value: 10, label: '10' },
                  { value: 25, label: '25' },
                  { value: 50, label: '50' },
                ]}
                onChange={(nextValue) => paymentsTable.setPerPage(Number(nextValue))}
                searchPlaceholder="Cari jumlah data..."
              />
              <button
                type="button"
                className="button button--subtle"
                disabled={paymentsTable.meta.currentPage <= 1}
                onClick={() => paymentsTable.setPage(paymentsTable.meta.currentPage - 1)}
              >
                Prev
              </button>
              <button
                type="button"
                className="button button--subtle"
                disabled={paymentsTable.meta.currentPage >= paymentsTable.meta.lastPage}
                onClick={() => paymentsTable.setPage(paymentsTable.meta.currentPage + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </SectionCard>
      ) : null}

      {mode === 'create' ? (
        <SectionCard title="Tambah pembayaran" description="Mode create pembayaran dalam file yang sama.">
          <form className="stack" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label className="field">
                <span className="field__label">Kepala keluarga / penagih</span>
                <SearchableSelect
                  value={selectedResidentId}
                  options={headOfFamiliesTable.rows.map((item) => ({
                    value: item.residentId,
                    label: `${item.residentName} - ${item.houseNumber}`,
                  }))}
                  onChange={(nextValue) => {
                    setSelectedResidentId(nextValue)
                    setSelectedBillIds([])
                    setAnnualPayment(false)
                    paymentBillsTable.setPage(1)
                  }}
                  searchPlaceholder="Cari kepala keluarga..."
                />
              </label>
              <label className="field">
                <span className="field__label">Tanggal bayar</span>
                <input
                  className="field-control"
                  type="date"
                  value={paymentForm.paymentDate}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, paymentDate: event.target.value }))}
                />
              </label>
              <label className="field">
                <span className="field__label">Metode</span>
                <SearchableSelect
                  value={paymentForm.paymentMethod}
                  options={[
                    { value: 'Transfer', label: 'Transfer' },
                    { value: 'Cash', label: 'Cash' },
                    { value: 'QRIS', label: 'QRIS' },
                  ]}
                  onChange={(nextValue) => setPaymentForm((current) => ({ ...current, paymentMethod: nextValue }))}
                  searchPlaceholder="Cari metode bayar..."
                />
              </label>
              <label className="field field--full">
                <span className="field__label">Catatan</span>
                <textarea
                  className="textarea-control"
                  value={paymentForm.notes}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, notes: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span className="field__label">Mode pembayaran</span>
                <span className="toggle">
                  <input
                    type="checkbox"
                    checked={annualPayment}
                    onChange={(event) => setAnnualPayment(event.target.checked)}
                  />
                  <span>
                    {annualPayment
                      ? 'Bayar 1 tahun: backend akan generate dan melunasi 12 bulan beruntun'
                      : 'Bayar tagihan terpilih saja'}
                  </span>
                </span>
              </label>
            </div>

            <div className="list">
              {residentOutstandingBills.length > 0 ? (
                residentOutstandingBills.map((item) => (
                  <label key={item.id} className="list-item">
                    <div className="split-line">
                      <div>
                        <h3 className="list-item__title">{item.billLabel}</h3>
                        <div className="list-item__meta">{item.houseNumber} · {item.residentName}</div>
                      </div>
                      <div className="toolbar__actions">
                        <StatusBadge status={item.status}>{item.statusLabel}</StatusBadge>
                        <input
                          type="checkbox"
                          checked={selectedBillIds.includes(String(item.id))}
                          onChange={() => toggleBill(item.id)}
                        />
                      </div>
                    </div>
                    <strong>{formatCurrency(item.remainingAmount)}</strong>
                  </label>
                ))
              ) : (
                <EmptyState title="Tidak ada outstanding" description="Kepala keluarga ini sudah lunas." />
              )}
            </div>

            <div className="pagination">
              <div className="pagination__meta">
                Tagihan: halaman {paymentBillsTable.meta.currentPage} dari {paymentBillsTable.meta.lastPage} · Total {paymentBillsTable.meta.total}
              </div>
              <div className="pagination__actions">
                <button
                  type="button"
                  className="button button--subtle"
                  disabled={paymentBillsTable.meta.currentPage <= 1}
                  onClick={() => paymentBillsTable.setPage(paymentBillsTable.meta.currentPage - 1)}
                >
                  Prev Tagihan
                </button>
                <button
                  type="button"
                  className="button button--subtle"
                  disabled={paymentBillsTable.meta.currentPage >= paymentBillsTable.meta.lastPage}
                  onClick={() => paymentBillsTable.setPage(paymentBillsTable.meta.currentPage + 1)}
                >
                  Next Tagihan
                </button>
              </div>
            </div>

            <div className="chip-row">
              <span className="chip">Total {formatCurrency(selectedTotal)}</span>
              {annualPayment ? (
                <span className="chip">Mode tahunan akan memakai tunggakan tertua sebagai acuan 12 bulan</span>
              ) : null}
              <button type="submit" className="button button--primary">Simpan</button>
            </div>
          </form>
        </SectionCard>
      ) : null}

      {mode === 'view' && selectedPayment ? (
        <SectionCard title="Detail pembayaran" description="Mode view transaksi pembayaran.">
          <div className="detail-grid">
            <DetailItem label="Tanggal" value={formatDateLong(selectedPayment.paymentDate)} />
            <DetailItem label="Rumah" value={selectedPayment.houseNumber} />
            <DetailItem label="Penghuni" value={selectedPayment.residentName} />
            <DetailItem label="Metode" value={selectedPayment.paymentMethod} />
            <DetailItem label="Total" value={formatCurrency(selectedPayment.totalPaid)} />
            <DetailItem label="Catatan" value={selectedPayment.notes || '-'} />
          </div>
          <div className="stack">
            <h3 className="section-card__title section-card__title--small">Alokasi pembayaran</h3>
            <div className="list">
              {selectedPayment.allocations.map((allocation, index) => (
                <article key={`${selectedPayment.id}-${index}`} className="list-item">
                  <div className="split-line">
                    <span>{allocation.billLabel} · {allocation.feeTypeName}</span>
                    <strong>{formatCurrency(allocation.amountPaid)}</strong>
                  </div>
                </article>
              ))}
            </div>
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
