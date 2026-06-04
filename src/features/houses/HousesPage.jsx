import { useMemo, useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'
import { normalizeHouse } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'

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
  dataVersion,
  deactivateHouseResident,
  db,
  houseHistories,
  outstandingBillDetails,
  saveHouse,
  setHeadOfFamily,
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
    { key: 'houseNumber', label: 'Rumah', sortKey: 'house_number' },
    { key: 'address', label: 'Alamat', sortKey: 'address' },
    {
      key: 'occupancyStatus',
      label: 'Status',
      sortKey: 'occupancy_status',
      render: (row) => (
        <StatusBadge status={row.occupancyStatus}>
          {row.occupancyStatus === 'occupied' ? 'Dihuni' : 'Kosong'}
        </StatusBadge>
      ),
    },
    { key: 'occupantName', label: 'Penghuni aktif', sortKey: 'occupant_name' },
    { key: 'outstanding', label: 'Outstanding', sortKey: 'outstanding', render: (row) => formatCurrency(row.outstanding) },
  ]

  const housesTable = usePaginatedCollection({
    endpoint: '/houses',
    initialSortBy: 'house_number',
    initialSortDirection: 'asc',
    mapItem: normalizeHouse,
    refreshKey: dataVersion,
  })

  const houseTableRows = useMemo(
    () =>
      housesTable.rows.map((house) => {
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
    [activeAssignments, housesTable.rows, outstandingBillDetails],
  )

  return (
    <ResourceWorkspace
      title="Rumah"
      description="Landing fitur fokus pada tabel rumah. Detail, create, dan edit masuk ke mode lain."
      items={enrichedHouses}
      isTableLoading={housesTable.isLoading}
      fields={houseFields}
      columns={houseColumns}
      onSearchChange={housesTable.setSearch}
      onSort={housesTable.handleSort}
      pagination={{
        currentPage: housesTable.meta.currentPage,
        lastPage: housesTable.meta.lastPage,
        perPage: housesTable.meta.perPage,
        total: housesTable.meta.total,
        onPageChange: housesTable.setPage,
        onPerPageChange: housesTable.setPerPage,
      }}
      searchValue={housesTable.search}
      selectedId={selectedHouseId}
      setSelectedId={setSelectedHouseId}
      sortBy={housesTable.sortBy}
      sortDirection={housesTable.sortDirection}
      tableRows={houseTableRows}
      createEmptyValue={() => ({ houseNumber: '', address: '', occupancyStatus: 'vacant' })}
      onSave={saveHouse}
      renderView={({ item }) => {
        if (!item) {
          return null
        }

        const history = houseHistories.filter((historyItem) => historyItem.houseId === item.id)
        const bills = billingRecords.monthlyBills.filter((bill) => bill.houseId === item.id).slice(0, 6)
        const currentAssignments = activeAssignments.filter((assignment) => assignment.houseId === item.id)
        const currentHeadOfFamily = currentAssignments.find((assignment) => assignment.isHeadOfFamily) ?? null

        return (
          <SectionCard title="Detail rumah" description="Mode view rumah beserta histori penghuni dan billing.">
            <div className="stack">
              <div className="detail-grid">
                <DetailItem label="Nomor rumah" value={item.houseNumber} />
                <DetailItem label="Alamat" value={item.address} />
                <DetailItem label="Status" value={item.occupancyStatus === 'occupied' ? 'Dihuni' : 'Kosong'} />
                <DetailItem label="Kepala keluarga" value={currentHeadOfFamily?.residentName ?? 'Belum ditentukan'} />
                <DetailItem label="Jumlah penghuni aktif" value={String(currentAssignments.length)} />
                <DetailItem label="Outstanding" value={formatCurrency(item.outstanding)} />
              </div>

              <SectionCard
                title="Penentuan penghuni rumah"
                description="Satu rumah bisa punya beberapa penghuni aktif. Kepala keluarga akan menjadi identitas penagih iuran."
                actions={
                  currentAssignments.length > 0 ? (
                    <button
                      type="button"
                      className="button button--subtle"
                      onClick={() => vacateHouse({ houseId: item.id, endDate: new Date().toISOString().slice(0, 10) })}
                    >
                      Nonaktifkan penghuni terbaru
                    </button>
                  ) : null
                }
              >
                {currentAssignments.length > 0 ? (
                  <div className="list">
                    {currentAssignments.map((assignment) => (
                      <article key={assignment.id} className="list-item">
                        <div className="split-line">
                          <div>
                            <h3 className="list-item__title">
                              {assignment.residentName}
                              {assignment.isHeadOfFamily ? ' · Kepala keluarga' : ''}
                            </h3>
                            <div className="list-item__meta">
                              {assignment.residentStatus === 'permanent' ? 'Tetap' : 'Kontrak'} ·
                              {' '}Mulai {formatDateLong(assignment.startDate)}
                            </div>
                          </div>
                          <div className="toolbar__actions">
                            {!assignment.isHeadOfFamily ? (
                              <button
                                type="button"
                                className="button button--ghost"
                                onClick={() => setHeadOfFamily({ assignmentId: assignment.id })}
                              >
                                Jadikan kepala keluarga
                              </button>
                            ) : null}
                            <button
                              type="button"
                              className="button button--subtle"
                              onClick={() => deactivateHouseResident({
                                assignmentId: assignment.id,
                                endDate: new Date().toISOString().slice(0, 10),
                              })}
                            >
                              Nonaktifkan
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="muted">Rumah ini belum punya penghuni aktif.</div>
                )}

                <AssignResidentForm
                  houseId={item.id}
                  residents={db.residents}
                  activeAssignments={activeAssignments}
                  hasHeadOfFamily={Boolean(currentHeadOfFamily)}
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

function AssignResidentForm({ activeAssignments, hasHeadOfFamily, houseId, onAssign, residents }) {
  const selectableResidents = residents.filter((resident) => {
    const activeAssignment = activeAssignments.find((item) => item.residentId === resident.id)
    return !activeAssignment
  })

  const [formValues, setFormValues] = useState({
    houseId: String(houseId),
    residentId: String(selectableResidents[0]?.id ?? ''),
    startDate: '2026-06-04',
    isHeadOfFamily: false,
  })

  async function handleSubmit(event) {
    event.preventDefault()
    if (!formValues.residentId) {
      return
    }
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
          <label className="field">
            <span className="field__label">Penagih iuran</span>
            <span className="toggle">
              <input
                type="checkbox"
                disabled={hasHeadOfFamily}
                checked={formValues.isHeadOfFamily}
                onChange={(event) => setFormValues((current) => ({ ...current, isHeadOfFamily: event.target.checked }))}
              />
              <span>
                {hasHeadOfFamily
                  ? 'Sudah ada kepala keluarga aktif'
                  : formValues.isHeadOfFamily
                    ? 'Jadikan kepala keluarga'
                    : 'Penghuni biasa'}
              </span>
            </span>
          </label>
        </div>
        {selectableResidents.length === 0 ? (
          <div className="muted">Semua penghuni yang tersedia sedang aktif di rumah lain.</div>
        ) : null}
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
