import { useMemo, useState } from 'react'
import { EmptyState } from '../../components/ui/EmptyState'
import { MetricCard } from '../../components/ui/MetricCard'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'

export function PaymentsPage({ db, outstandingBillDetails, recordPayment }) {
  const [selectedResidentId, setSelectedResidentId] = useState(String(outstandingBillDetails[0]?.residentId ?? ''))
  const [selectedBillDetailIds, setSelectedBillDetailIds] = useState([])
  const [paymentForm, setPaymentForm] = useState({
    paymentDate: '2026-06-04',
    paymentMethod: 'Transfer',
    notes: '',
  })

  const residentOutstandingItems = useMemo(
    () =>
      outstandingBillDetails.filter(
        (item) => String(item.residentId) === selectedResidentId,
      ),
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

  function handleSubmit(event) {
    event.preventDefault()
    if (selectedBillDetailIds.length === 0) {
      return
    }

    recordPayment({
      ...paymentForm,
      billDetailIds: selectedBillDetailIds,
    })
    setSelectedBillDetailIds([])
    setPaymentForm({ paymentDate: '2026-06-04', paymentMethod: 'Transfer', notes: '' })
  }

  return (
    <div className="page">
      <section className="section-card">
        <div className="section-card__header">
          <div>
            <h2 className="section-card__title">Kelola pembayaran iuran</h2>
            <p className="section-card__description">
              Form ini mendukung pelunasan beberapa detail tagihan sekaligus, jadi skenario bayar beberapa bulan tetap
              bisa diwakili.
            </p>
          </div>
        </div>
      </section>

      <div className="grid-three">
        <MetricCard label="Total pembayaran tercatat" value={db.payments.length} />
        <MetricCard label="Outstanding saat ini" value={formatCurrency(outstandingBillDetails.reduce((total, item) => total + item.remainingAmount, 0))} />
        <MetricCard label="Target pembayaran dipilih" value={formatCurrency(selectedTotal)} />
      </div>

      <div className="grid-two">
        <SectionCard title="Pilih tagihan" description="Checklist detail tagihan yang dibayar pada transaksi ini.">
          <div className="stack">
            <label className="field">
              <span className="field__label">Pilih penghuni</span>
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

            {residentOutstandingItems.length > 0 ? (
              <div className="list">
                {residentOutstandingItems.map((item) => (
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
                    <div className="split-line">
                      <StatusBadge status={item.status}>{item.statusLabel}</StatusBadge>
                      <strong>{formatCurrency(item.remainingAmount)}</strong>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <EmptyState title="Tidak ada outstanding" description="Penghuni ini sudah lunas untuk seluruh tagihan aktif." />
            )}
          </div>
        </SectionCard>

        <SectionCard title="Buat transaksi pembayaran" description="Nanti payload ini bisa dikirim ke endpoint payment custom.">
          <form className="stack" onSubmit={handleSubmit}>
            <div className="form-grid">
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
            <div className="chip-row">
              <span className="chip">Total dibayar: <strong>{formatCurrency(selectedTotal)}</strong></span>
              <button type="submit" className="button button--primary">Catat pembayaran</button>
            </div>
          </form>
        </SectionCard>
      </div>

      <SectionCard title="Riwayat pembayaran" description="Data transaksi terbaru dengan alokasi ke monthly bill detail.">
        <div className="timeline">
          {db.payments
            .slice()
            .sort((left, right) => right.paymentDate.localeCompare(left.paymentDate))
            .map((payment) => {
              const resident = db.residents.find((item) => item.id === payment.residentId)
              const house = db.houses.find((item) => item.id === payment.houseId)
              return (
                <article key={payment.id} className="timeline__item">
                  <div className="split-line">
                    <div>
                      <strong>{house?.houseNumber} - {resident?.fullName}</strong>
                      <div className="muted">
                        {formatDateLong(payment.paymentDate)} via {payment.paymentMethod}
                      </div>
                    </div>
                    <strong>{formatCurrency(payment.totalPaid)}</strong>
                  </div>
                  <div className="muted">
                    {payment.allocations.length} detail tagihan · {payment.notes || 'Tanpa catatan'}
                  </div>
                </article>
              )
            })}
        </div>
      </SectionCard>
    </div>
  )
}
