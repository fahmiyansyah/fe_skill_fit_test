import { useMemo, useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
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
  vacateHouse,
}) {
  const [selectedHouseId, setSelectedHouseId] = useState(db.houses[0]?.id ?? null)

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

  return (
    <ResourceWorkspace
      title="Rumah"
      description="Landing fitur fokus pada tabel rumah. Detail, create, dan edit masuk ke mode lain."
      items={enrichedHouses}
      fields={houseFields}
      columns={houseColumns}
      selectedId={selectedHouseId}
      setSelectedId={setSelectedHouseId}
      searchKeys={['houseNumber', 'address', 'occupantName']}
      createEmptyValue={() => ({ houseNumber: '', address: '', occupancyStatus: 'vacant' })}
      onSave={saveHouse}
      renderView={({ item }) => {
        if (!item) {
          return null
        }

        const history = houseHistories.filter((historyItem) => historyItem.houseId === item.id)
        const bills = billingRecords.monthlyBills.filter((bill) => bill.houseId === item.id).slice(0, 6)
        const currentAssignment = activeAssignments.find((assignment) => assignment.houseId === item.id) ?? null

        return (
          <SectionCard title="Detail rumah" description="Mode view rumah beserta histori penghuni dan billing.">
            <div className="stack">
              <div className="detail-grid">
                <DetailItem label="Nomor rumah" value={item.houseNumber} />
                <DetailItem label="Alamat" value={item.address} />
                <DetailItem label="Status" value={item.occupancyStatus === 'occupied' ? 'Dihuni' : 'Kosong'} />
                <DetailItem label="Penghuni aktif" value={item.occupantName} />
                <DetailItem label="Outstanding" value={formatCurrency(item.outstanding)} />
              </div>

              <SectionCard
                title="Penentuan penghuni rumah"
                description="Tentukan siapa yang menempati rumah ini atau kosongkan rumah saat penghuni pindah."
                actions={
                  currentAssignment ? (
                    <button
                      type="button"
                      className="button button--subtle"
                      onClick={() => vacateHouse({ houseId: item.id, endDate: new Date().toISOString().slice(0, 10) })}
                    >
                      Kosongkan rumah
                    </button>
                  ) : null
                }
              >
                {currentAssignment ? (
                  <div className="detail-grid">
                    <DetailItem label="Penghuni saat ini" value={currentAssignment.residentName} />
                    <DetailItem label="Mulai huni" value={formatDateLong(currentAssignment.startDate)} />
                    <DetailItem
                      label="Tipe penghuni"
                      value={currentAssignment.residentStatus === 'permanent' ? 'Tetap' : 'Kontrak'}
                    />
                  </div>
                ) : (
                  <div className="muted">Rumah ini belum punya penghuni aktif.</div>
                )}

                <AssignResidentForm
                  houseId={item.id}
                  residents={db.residents}
                  activeAssignments={activeAssignments}
                  currentResidentId={currentAssignment?.residentId ?? null}
                  onAssign={assignResidentToHouse}
                />
              </SectionCard>

              <div className="grid-two">
                <SectionCard title="Histori penghuni">
                  <div className="timeline">
                    {history.map((historyItem) => (
                      <article key={historyItem.id} className="timeline__item">
                        <strong>{historyItem.residentName}</strong>
                        <div className="muted">
                          {formatDateLong(historyItem.startDate)} sampai {historyItem.endDate ? formatDateLong(historyItem.endDate) : 'sekarang'}
                        </div>
                      </article>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard title="Billing rumah">
                  <div className="list">
                    {bills.map((bill) => (
                      <article key={bill.id} className="list-item">
                        <div className="split-line">
                          <div>
                            <h3 className="list-item__title">{bill.billLabel}</h3>
                            <div className="list-item__meta">{bill.residentName}</div>
                          </div>
                          <StatusBadge status={bill.status}>{bill.statusLabel}</StatusBadge>
                        </div>
                        <strong>{formatCurrency(bill.remainingAmount)}</strong>
                      </article>
                    ))}
                  </div>
                </SectionCard>
              </div>
            </div>
          </SectionCard>
        )
      }}
    />
  )
}

function AssignResidentForm({ activeAssignments, currentResidentId, houseId, onAssign, residents }) {
  const [formValues, setFormValues] = useState({
    houseId: String(houseId),
    residentId: String(residents[0]?.id ?? ''),
    startDate: '2026-06-04',
    endDate: '',
  })

  const selectableResidents = residents.filter((resident) => {
    const activeAssignment = activeAssignments.find((item) => item.residentId === resident.id)

    if (!activeAssignment) {
      return true
    }

    return resident.id === currentResidentId
  })

  async function handleSubmit(event) {
    event.preventDefault()
    await onAssign({ ...formValues, houseId: String(houseId) })
  }

  return (
    <SectionCard title="Assign penghuni">
      <form className="stack" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="field">
            <span className="field__label">Penghuni</span>
            <select
              className="select-control"
              value={formValues.residentId}
              onChange={(event) => setFormValues((current) => ({ ...current, residentId: event.target.value }))}
            >
              {selectableResidents.map((resident) => (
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
              value={formValues.startDate}
              onChange={(event) => setFormValues((current) => ({ ...current, startDate: event.target.value }))}
            />
          </label>
        </div>
        <button type="submit" className="button button--primary">
          Simpan assignment
        </button>
      </form>
    </SectionCard>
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
