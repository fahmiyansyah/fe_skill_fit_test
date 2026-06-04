import { useMemo, useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatDateLong } from '../../lib/formatters'
import { normalizeResident } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'

const residentFields = [
  { name: 'id', type: 'hidden' },
  { name: 'fullName', label: 'Nama lengkap', placeholder: 'Nama warga' },
  { name: 'phoneNumber', label: 'Nomor telepon', placeholder: '08xxxxxxxxxx' },
  {
    name: 'residentStatus',
    label: 'Status penghuni',
    type: 'select',
    options: [
      { value: 'permanent', label: 'Tetap' },
      { value: 'contract', label: 'Kontrak' },
    ],
  },
  {
    name: 'ktpPhoto',
    label: 'File KTP',
    type: 'file',
    accept: '.jpg,.jpeg,.png,.webp,.gif,.pdf',
    hint: 'Upload file KTP. Backend menyimpan nama file hasil upload.',
    fullWidth: true,
  },
  {
    name: 'isMarried',
    label: 'Status pernikahan',
    type: 'checkbox',
    checkedLabel: 'Sudah menikah',
    uncheckedLabel: 'Belum menikah',
    fullWidth: true,
  },
]

export function ResidentsPage({ dataVersion, db, houseHistories, saveResident }) {
  const [selectedResidentId, setSelectedResidentId] = useState(db.residents[0]?.id ?? null)

  const enrichedResidents = useMemo(
    () =>
      db.residents.map((resident) => {
        const activeResidence = houseHistories.find(
          (history) => history.residentId === resident.id && history.isActive,
        )

        return {
          ...resident,
          activeHouseNumber: activeResidence?.houseNumber ?? 'Belum ditempatkan',
        }
      }),
    [db.residents, houseHistories],
  )

  const residentColumns = [
    { key: 'fullName', label: 'Nama', sortKey: 'full_name' },
    { key: 'phoneNumber', label: 'Telepon', sortKey: 'phone_number' },
    {
      key: 'residentStatus',
      label: 'Status',
      sortKey: 'resident_status',
      render: (row) => (
        <StatusBadge status={row.residentStatus}>
          {row.residentStatus === 'permanent' ? 'Tetap' : 'Kontrak'}
        </StatusBadge>
      ),
    },
    { key: 'activeHouseNumber', label: 'Rumah aktif', sortKey: 'active_house_number' },
  ]

  const residentsTable = usePaginatedCollection({
    endpoint: '/residents',
    initialSortBy: 'full_name',
    initialSortDirection: 'asc',
    mapItem: normalizeResident,
    refreshKey: dataVersion,
  })

  const residentTableRows = useMemo(
    () =>
      residentsTable.rows.map((resident) => {
        const activeResidence = houseHistories.find(
          (history) => history.residentId === resident.id && history.isActive,
        )

        return {
          ...resident,
          activeHouseNumber: activeResidence?.houseNumber ?? 'Belum ditempatkan',
        }
      }),
    [houseHistories, residentsTable.rows],
  )

  return (
    <ResourceWorkspace
      title="Penghuni"
      description="Landing fitur hanya memuat tabel. Create, edit, dan view dibuka dalam mode halaman yang sama."
      items={enrichedResidents}
      isTableLoading={residentsTable.isLoading}
      fields={residentFields}
      columns={residentColumns}
      onSearchChange={residentsTable.setSearch}
      onSort={residentsTable.handleSort}
      pagination={{
        currentPage: residentsTable.meta.currentPage,
        lastPage: residentsTable.meta.lastPage,
        perPage: residentsTable.meta.perPage,
        total: residentsTable.meta.total,
        onPageChange: residentsTable.setPage,
        onPerPageChange: residentsTable.setPerPage,
      }}
      searchValue={residentsTable.search}
      selectedId={selectedResidentId}
      setSelectedId={setSelectedResidentId}
      sortBy={residentsTable.sortBy}
      sortDirection={residentsTable.sortDirection}
      tableRows={residentTableRows}
      createEmptyValue={() => ({
        fullName: '',
        phoneNumber: '',
        residentStatus: 'permanent',
        ktpPhoto: '',
        isMarried: false,
      })}
      onSave={saveResident}
      renderView={({ item }) => {
        if (!item) {
          return null
        }

        const residentHistory = houseHistories.filter((history) => history.residentId === item.id)

        return (
          <SectionCard title="Detail penghuni" description="Mode view untuk data penghuni.">
            <div className="stack">
              <div className="detail-grid">
                <DetailItem label="Nama" value={item.fullName} />
                <DetailItem label="Telepon" value={item.phoneNumber} />
                <DetailItem
                  label="Status"
                  value={item.residentStatus === 'permanent' ? 'Tetap' : 'Kontrak'}
                />
                <DetailItem label="Menikah" value={item.isMarried ? 'Sudah' : 'Belum'} />
                <DetailItem label="Rumah aktif" value={item.activeHouseNumber} />
                <DetailItem label="Foto KTP" value={item.ktpPhoto} />
              </div>

              <div className="stack">
                <h3 className="section-card__title section-card__title--small">Riwayat rumah</h3>
                <div className="timeline">
                  {residentHistory.map((history) => (
                    <article key={history.id} className="timeline__item">
                      <strong>{history.houseNumber}</strong>
                      <div className="muted">
                        {formatDateLong(history.startDate)} sampai {history.endDate ? formatDateLong(history.endDate) : 'sekarang'}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </SectionCard>
        )
      }}
    />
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
