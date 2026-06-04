import { useMemo, useState } from 'react'
import { DataTable } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { SectionCard } from '../../components/ui/SectionCard'
import { formatCurrency, formatDateLong } from '../../lib/formatters'

export function PaymentsPage({ db, outstandingBillDetails, recordPayment }) {
  const [mode, setMode] = useState('table')
  const [selectedPaymentId, setSelectedPaymentId] = useState(db.payments[0]?.id ?? null)
  const [selectedResidentId, setSelectedResidentId] = useState(String(outstandingBillDetails[0]?.residentId ?? ''))
  const [selectedBillDetailIds, setSelectedBillDetailIds] = useState([])
  const [paymentForm, setPaymentForm] = useState({
    paymentDate: '2026-06-04',
    paymentMethod: 'Transfer',
    notes: '',
  })

  const paymentRows = useMemo(
    () =>
      db.payments
        .slice()
        .sort((left, right) => right.paymentDate.localeCompare(left.paymentDate))
        .map((payment) => {
          const resident = db.residents.find((item) => item.id === payment.residentId)
          const house = db.houses.find((item) => item.id === payment.houseId)
          return {
            ...payment,
            residentName: resident?.fullName ?? '-',
            houseNumber: house?.houseNumber ?? '-',
          }
        }),
    [db.houses, db.payments, db.residents],
  )

  const selectedPayment = paymentRows.find((item) => item.id === selectedPaymentId) ?? null
  const residentOutstandingItems = useMemo(
    () => outstandingBillDetails.filter((item) => String(item.residentId) === selectedResidentId),
    [outstandingBillDetails, selectedResidentId],
  )

  const selectedTotal = residentOutstandingItems
    .filter((item) => selectedBillDetailIds.includes(String(item.id)))
    .reduce((total, item) => total + item.remainingAmount, 0)

  function toggleBillDetail(billDetailId) {
    setSelectedBillDetailIds((current) =>
      current.includes(String(billDetailId))
        ? current.filter((item) => item !== String(billDetailId))
        : [...current, String(billDetailId)],
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (selectedBillDetailIds.length === 0) {
      return
    }

    await recordPayment({
      ...paymentForm,
      billDetailIds: selectedBillDetailIds,
    })
    setSelectedBillDetailIds([])
    setPaymentForm({ paymentDate: '2026-06-04', paymentMethod: 'Transfer', notes: '' })
    setMode('table')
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
          <DataTable
            columns={[
              { key: 'paymentDate', label: 'Tanggal', render: (row) => formatDateLong(row.paymentDate) },
              { key: 'houseNumber', label: 'Rumah' },
              { key: 'residentName', label: 'Penghuni' },
              { key: 'paymentMethod', label: 'Metode' },
              { key: 'totalPaid', label: 'Total', render: (row) => formatCurrency(row.totalPaid) },
            ]}
            rows={paymentRows}
            selectedId={selectedPaymentId}
            onRowClick={(row) => {
              setSelectedPaymentId(row.id)
              setMode('view')
            }}
          />
        </SectionCard>
      ) : null}

      {mode === 'create' ? (
        <SectionCard title="Tambah pembayaran" description="Mode create pembayaran dalam file yang sama.">
          <form className="stack" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label className="field">
                <span className="field__label">Kepala keluarga / penagih</span>
                <select
                  className="select-control"
                  value={selectedResidentId}
                  onChange={(event) => {
                    setSelectedResidentId(event.target.value)
                    setSelectedBillDetailIds([])
                  }}
                >
                  {[...new Map(outstandingBillDetails.map((item) => [item.residentId, item])).values()].map((item) => (
                    <option key={item.residentId} value={item.residentId}>
                      {item.residentName} - {item.houseNumber}
                    </option>
                  ))}
                </select>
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
                <select
                  className="select-control"
                  value={paymentForm.paymentMethod}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, paymentMethod: event.target.value }))}
                >
                  <option>Transfer</option>
                  <option>Cash</option>
                  <option>QRIS</option>
                </select>
              </label>
              <label className="field field--full">
                <span className="field__label">Catatan</span>
                <textarea
                  className="textarea-control"
                  value={paymentForm.notes}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, notes: event.target.value }))}
                />
              </label>
            </div>

            <div className="list">
              {residentOutstandingItems.length > 0 ? (
                residentOutstandingItems.map((item) => (
                  <label key={item.id} className="list-item">
                    <div className="split-line">
                      <div>
                        <h3 className="list-item__title">{item.billLabel}</h3>
                        <div className="list-item__meta">{item.feeTypeName} · {item.houseNumber}</div>
                      </div>
                      <input
                        type="checkbox"
                    checked={selectedBillDetailIds.includes(String(item.id))}
                    onChange={() => toggleBillDetail(item.id)}
                  />
                    </div>
                    <strong>{formatCurrency(item.remainingAmount)}</strong>
                  </label>
                ))
              ) : (
                <EmptyState title="Tidak ada outstanding" description="Kepala keluarga ini sudah lunas." />
              )}
            </div>

            <div className="chip-row">
              <span className="chip">Total {formatCurrency(selectedTotal)}</span>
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
                    <span>Detail #{allocation.monthlyBillDetailId}</span>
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
