import { useMemo, useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { EmptyState } from '../../components/ui/EmptyState'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'

const houseFields = [
  { name: 'id', type: 'hidden' },
  { name: 'houseNumber', label: 'Nomor rumah', placeholder: 'A-16' },
  { name: 'address', label: 'Alamat', fullWidth: true, placeholder: 'Jl. Bougenville No. 16' },
  {
    name: 'occupancyStatus',
    label: 'Status hunian',
    type: 'select',
    options: [
      { value: 'occupied', label: 'Dihuni' },
      { value: 'vacant', label: 'Tidak dihuni' },
    ],
  },
]

export function HousesPage({
  activeAssignments,
  assignResidentToHouse,
  billingRecords,
  db,
  houseHistories,
  outstandingBillDetails,
  saveHouse,
}) {
  const [selectedHouseId, setSelectedHouseId] = useState(db.houses[0]?.id ?? null)
  const [assignmentForm, setAssignmentForm] = useState({
    houseId: String(selectedHouseId ?? ''),
    residentId: String(db.residents[0]?.id ?? ''),
    startDate: '2026-06-04',
    endDate: '',
  })

  const enrichedHouses = useMemo(
    () =>
      db.houses.map((house) => {
        const activeAssignment = activeAssignments.find((item) => item.houseId === house.id)
        const outstanding = outstandingBillDetails
          .filter((item) => item.houseId === house.id)
          .reduce((total, item) => total + item.remainingAmount, 0)

        return {
          ...house,
          occupantName: activeAssignment?.residentName ?? 'Belum ada penghuni aktif',
          outstanding,
        }
      }),
    [activeAssignments, db.houses, outstandingBillDetails],
  )

  const houseColumns = [
    { key: 'houseNumber', label: 'Rumah' },
    { key: 'address', label: 'Alamat' },
    {
      key: 'occupancyStatus',
      label: 'Status',
      render: (row) => (
        <StatusBadge status={row.occupancyStatus}>
          {row.occupancyStatus === 'occupied' ? 'Dihuni' : 'Kosong'}
        </StatusBadge>
      ),
    },
    { key: 'occupantName', label: 'Penghuni aktif' },
    { key: 'outstanding', label: 'Outstanding', render: (row) => formatCurrency(row.outstanding) },
  ]

  function handleAssign(event) {
    event.preventDefault()
    assignResidentToHouse(assignmentForm)
  }

  return (
    <div className="page">
      <ResourceWorkspace
        title="Manajemen rumah"
        description="Rumah dapat diedit, dipetakan ke penghuni, dan dilihat histori hunian maupun billing-nya."
        items={enrichedHouses}
        fields={houseFields}
        columns={houseColumns}
        selectedId={selectedHouseId}
        setSelectedId={(houseId) => {
          setSelectedHouseId(houseId)
          setAssignmentForm((current) => ({ ...current, houseId: String(houseId ?? '') }))
        }}
        searchKeys={['houseNumber', 'address', 'occupantName']}
        createEmptyValue={() => ({ houseNumber: '', address: '', occupancyStatus: 'vacant' })}
        onSave={saveHouse}
        renderDetails={(house) => {
          if (!house) {
            return <EmptyState title="Pilih rumah" description="Detail penghuni, histori, dan billing akan tampil di sini." />
          }

          const history = houseHistories.filter((item) => item.houseId === house.id)
          const bills = billingRecords.monthlyBills.filter((item) => item.houseId === house.id).slice(0, 6)

          return (
            <>
              <SectionCard title="Assign penghuni" description="Historical assignment akan bertambah setiap kali data disimpan.">
                <form className="stack" onSubmit={handleAssign}>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field__label">Penghuni</span>
                      <select
                        className="select-control"
                        value={assignmentForm.residentId}
                        onChange={(event) =>
                          setAssignmentForm((current) => ({ ...current, residentId: event.target.value }))
                        }
                      >
                        {db.residents.map((resident) => (
                          <option key={resident.id} value={resident.id}>
                            {resident.fullName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span className="field__label">Mulai huni</span>
                      <input
                        className="field-control"
                        type="date"
                        value={assignmentForm.startDate}
                        onChange={(event) =>
                          setAssignmentForm((current) => ({ ...current, startDate: event.target.value }))
                        }
                      />
                    </label>
                    <label className="field field--full">
                      <span className="field__label">Tanggal selesai</span>
                      <input
                        className="field-control"
                        type="date"
                        value={assignmentForm.endDate}
                        onChange={(event) =>
                          setAssignmentForm((current) => ({ ...current, endDate: event.target.value }))
                        }
                      />
                    </label>
                  </div>
                  <button type="submit" className="button button--primary">Simpan assignment</button>
                </form>
              </SectionCard>

              <SectionCard title="Historical penghuni" description="Riwayat siapa saja yang pernah tinggal di rumah ini.">
                {history.length > 0 ? (
                  <div className="timeline">
                    {history.map((item) => (
                      <article key={item.id} className="timeline__item">
                        <strong>{item.residentName}</strong>
                        <div className="muted">
                          {formatDateLong(item.startDate)} sampai {item.endDate ? formatDateLong(item.endDate) : 'sekarang'}
                        </div>
                        <StatusBadge status={item.isActive ? 'active' : 'inactive'}>
                          {item.isActive ? 'Aktif' : 'Selesai'}
                        </StatusBadge>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="Belum ada histori" description="Assignment penghuni akan menambah historical rumah ini." />
                )}
              </SectionCard>

              <SectionCard title="Riwayat billing rumah" description="Preview tagihan bulanan yang di-generate dari assignment aktif.">
                {bills.length > 0 ? (
                  <div className="list">
                    {bills.map((bill) => (
                      <article key={bill.id} className="list-item">
                        <div className="split-line">
                          <div>
                            <h3 className="list-item__title">{bill.residentName}</h3>
                            <div className="list-item__meta">{bill.billLabel}</div>
                          </div>
                          <StatusBadge status={bill.status}>{bill.statusLabel}</StatusBadge>
                        </div>
                        <div className="split-line">
                          <span>Total tagihan</span>
                          <strong>{formatCurrency(bill.totalAmount)}</strong>
                        </div>
                        <div className="split-line">
                          <span>Sisa tagihan</span>
                          <strong>{formatCurrency(bill.remainingAmount)}</strong>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="Belum ada billing" description="Billing akan muncul jika rumah memiliki penghuni pada tahun aktif." />
                )}
              </SectionCard>
            </>
          )
        }}
      />
    </div>
  )
}
