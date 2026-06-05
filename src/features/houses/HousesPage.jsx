import { useMemo, useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SearchableSelect } from '../../components/ui/SearchableSelect'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'
import { normalizeHouse, normalizeMonthlyBill } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'
import { success, error } from '../../lib/notifications'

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

              <div className="grid-two">
                <HistoryModal houseId={item.id} dataVersion={dataVersion} />
                <BillingModal houseId={item.id} dataVersion={dataVersion} />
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
                <AssignmentList
                  currentAssignments={currentAssignments}
                  currentHeadOfFamily={currentHeadOfFamily}
                  deactivateHouseResident={deactivateHouseResident}
                  setHeadOfFamily={setHeadOfFamily}
                />

                <AddResidentModal
                  houseId={item.id}
                  residents={db.residents}
                  activeAssignments={activeAssignments}
                  hasHeadOfFamily={Boolean(currentHeadOfFamily)}
                  onAssign={assignResidentToHouse}
                  dataVersion={dataVersion}
                />
              </SectionCard>
            </div>
          </SectionCard>
        )
      }}
    />
  )
}

function AssignmentList({ currentAssignments, currentHeadOfFamily, deactivateHouseResident, setHeadOfFamily }) {
  if (currentAssignments.length === 0) {
    return <div className="muted">Rumah ini belum punya penghuni aktif.</div>
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Nama Penghuni</th>
            <th>Status Penghuni</th>
            <th>Mulai Huni</th>
            <th>Tipe</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {currentAssignments.map((assignment) => (
            <tr key={assignment.id}>
              <td>{assignment.residentName}{assignment.isHeadOfFamily ? ' · Kepala keluarga' : ''}</td>
              <td>{assignment.residentStatus === 'permanent' ? 'Tetap' : 'Kontrak'}</td>
              <td>{formatDateLong(assignment.startDate)}</td>
              <td>
                <StatusBadge status={assignment.isHeadOfFamily ? 'active' : 'inactive'}>
                  {assignment.isHeadOfFamily ? 'Kepala Keluarga' : 'Penghuni Biasa'}
                </StatusBadge>
              </td>
              <td>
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
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function AddResidentModal({ houseId, residents, activeAssignments, hasHeadOfFamily, onAssign, dataVersion }) {
  const [isOpen, setIsOpen] = useState(false)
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
    try {
      await onAssign({ ...formValues, houseId: String(houseId) })
      success('Penghuni berhasil ditambahkan')
      setFormValues({
        houseId: String(houseId),
        residentId: String(selectableResidents[0]?.id ?? ''),
        startDate: '2026-06-04',
        isHeadOfFamily: false,
      })
      setIsOpen(false)
    } catch (err) {
      error(err.message || 'Gagal menambahkan penghuni')
    }
  }

  return (
    <>
      <div className="chip-row">
        <button
          type="button"
          className="button button--primary"
          onClick={() => setIsOpen(true)}
        >
          Tambah penghuni baru
        </button>
      </div>

      {isOpen ? (
        <div className="modal-overlay" onClick={() => setIsOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Tambah Penghuni Baru</h2>
              <button
                type="button"
                className="button button--ghost"
                onClick={() => setIsOpen(false)}
              >
                Tutup
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <label className="field">
                    <span className="field__label">Penghuni</span>
                    <SearchableSelect
                      value={formValues.residentId}
                      options={selectableResidents.map((resident) => ({
                        value: resident.id,
                        label: resident.fullName,
                      }))}
                      onChange={(nextValue) => setFormValues((current) => ({ ...current, residentId: nextValue }))}
                      searchPlaceholder="Cari penghuni..."
                    />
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
              </div>
              <div className="modal-footer">
                <div className="toolbar">
                  <button type="submit" className="button button--primary">
                    Simpan
                  </button>
                  <button
                    type="button"
                    className="button button--subtle"
                    onClick={() => setIsOpen(false)}
                  >
                    Batal
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  )
}

function normalizeHouseHistory(item) {
  return {
    id: item.id,
    residentName: item.resident?.full_name ?? '-',
    startDate: item.start_date,
    endDate: item.end_date,
    isActive: Boolean(item.is_active),
    isHeadOfFamily: Boolean(item.is_head_of_family),
  }
}

function HistoryModal({ houseId, dataVersion }) {
  const [isOpen, setIsOpen] = useState(false)
  const historyTable = usePaginatedCollection({
    endpoint: '/house-residents',
    extraParams: {
      house_id: houseId,
      with: 'resident',
    },
    initialSortBy: 'start_date',
    initialSortDirection: 'desc',
    mapItem: normalizeHouseHistory,
    refreshKey: `${dataVersion}-${houseId}`,
  })

  return (
    <>
      <SectionCard title="Histori penghuni">
        <button
          type="button"
          className="button button--ghost"
          onClick={() => setIsOpen(true)}
        >
          Lihat histori ({historyTable.meta.total})
        </button>
      </SectionCard>

      {isOpen ? (
        <div className="modal-overlay" onClick={() => setIsOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Histori Penghuni</h2>
              <button
                type="button"
                className="button button--ghost"
                onClick={() => setIsOpen(false)}
              >
                Tutup
              </button>
            </div>
            <div className="modal-body">
              {historyTable.rows.length > 0 ? (
                <div className="timeline">
                  {historyTable.rows.map((historyItem) => (
                    <article key={historyItem.id} className="timeline__item">
                      <strong>
                        {historyItem.residentName}
                        {historyItem.isHeadOfFamily ? ' · Kepala keluarga' : ''}
                      </strong>
                      <div className="muted">
                        {formatDateLong(historyItem.startDate)} sampai {historyItem.endDate ? formatDateLong(historyItem.endDate) : 'sekarang'}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="muted">Belum ada histori penghuni.</div>
              )}
            </div>
            {historyTable.meta.lastPage > 1 ? (
              <div className="modal-footer">
                <div className="pagination">
                  <div className="pagination__meta">
                    Halaman {historyTable.meta.currentPage} dari {historyTable.meta.lastPage} · Total {historyTable.meta.total}
                  </div>
                  <div className="pagination__actions">
                    <button
                      type="button"
                      className="button button--subtle"
                      disabled={historyTable.meta.currentPage <= 1}
                      onClick={() => historyTable.setPage(historyTable.meta.currentPage - 1)}
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      className="button button--subtle"
                      disabled={historyTable.meta.currentPage >= historyTable.meta.lastPage}
                      onClick={() => historyTable.setPage(historyTable.meta.currentPage + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  )
}

function BillingModal({ houseId, dataVersion }) {
  const [isOpen, setIsOpen] = useState(false)
  const billsTable = usePaginatedCollection({
    endpoint: '/monthly-bills',
    extraParams: {
      house_id: houseId,
      with: 'resident',
    },
    initialSortBy: 'bill_year',
    initialSortDirection: 'desc',
    mapItem: normalizeMonthlyBill,
    refreshKey: `${dataVersion}-${houseId}`,
  })

  return (
    <>
      <SectionCard title="Billing rumah">
        <button
          type="button"
          className="button button--ghost"
          onClick={() => setIsOpen(true)}
        >
          Lihat billing ({billsTable.meta.total})
        </button>
      </SectionCard>

      {isOpen ? (
        <div className="modal-overlay" onClick={() => setIsOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Billing Rumah</h2>
              <button
                type="button"
                className="button button--ghost"
                onClick={() => setIsOpen(false)}
              >
                Tutup
              </button>
            </div>
            <div className="modal-body">
              {billsTable.rows.length > 0 ? (
                <div className="list">
                  {billsTable.rows.map((bill) => (
                    <article key={bill.id} className="list-item">
                      <div className="split-line">
                        <div>
                          <h3 className="list-item__title">{bill.billLabel}</h3>
                          <div className="list-item__meta">{bill.residentName}</div>
                        </div>
                        <StatusBadge status={bill.status}>{bill.statusLabel}</StatusBadge>
                      </div>
                      <strong>{formatCurrency(bill.totalAmount)}</strong>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="muted">Belum ada billing.</div>
              )}
            </div>
            {billsTable.meta.lastPage > 1 ? (
              <div className="modal-footer">
                <div className="pagination">
                  <div className="pagination__meta">
                    Halaman {billsTable.meta.currentPage} dari {billsTable.meta.lastPage} · Total {billsTable.meta.total}
                  </div>
                  <div className="pagination__actions">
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
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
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
