import { useMemo, useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { EmptyState } from '../../components/ui/EmptyState'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatDateLong } from '../../lib/formatters'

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
    label: 'Foto KTP URL',
    placeholder: 'https://...',
    fullWidth: true,
    hint: 'Sementara pakai URL agar setup FE bisa langsung jalan.',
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

export function ResidentsPage({ db, houseHistories, saveResident }) {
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
    { key: 'fullName', label: 'Nama' },
    { key: 'phoneNumber', label: 'Telepon' },
    {
      key: 'residentStatus',
      label: 'Status',
      render: (row) => (
        <StatusBadge status={row.residentStatus}>
          {row.residentStatus === 'permanent' ? 'Tetap' : 'Kontrak'}
        </StatusBadge>
      ),
    },
    { key: 'activeHouseNumber', label: 'Rumah aktif' },
    {
      key: 'isMarried',
      label: 'Menikah',
      render: (row) => (
        <StatusBadge status={row.isMarried ? 'married' : 'inactive'}>
          {row.isMarried ? 'Sudah' : 'Belum'}
        </StatusBadge>
      ),
    },
  ]

  return (
    <ResourceWorkspace
      title="Manajemen penghuni"
      description="Master penghuni dibuat reusable agar mudah dipetakan ke rumah, billing, dan pembayaran."
      items={enrichedResidents}
      fields={residentFields}
      columns={residentColumns}
      selectedId={selectedResidentId}
      setSelectedId={setSelectedResidentId}
      searchKeys={['fullName', 'phoneNumber', 'activeHouseNumber']}
      createEmptyValue={() => ({
        fullName: '',
        phoneNumber: '',
        residentStatus: 'permanent',
        ktpPhoto: '',
        isMarried: false,
      })}
      onSave={saveResident}
      renderDetails={(resident) => {
        if (!resident) {
          return (
            <EmptyState
              title="Pilih penghuni"
              description="Preview KTP dan histori tinggal akan tampil ketika sebuah baris dipilih."
            />
          )
        }

        const residentHistory = houseHistories.filter((item) => item.residentId === resident.id)

        return (
          <>
            <SectionCard title="Preview identitas" description="Bisa diganti upload object storage saat backend tersedia.">
              <div className="photo-card">
                <img src={resident.ktpPhoto} alt={`KTP ${resident.fullName}`} />
                <div className="chip-row">
                  <span className="chip">{resident.phoneNumber}</span>
                  <span className="chip">
                    {resident.residentStatus === 'permanent' ? 'Penghuni tetap' : 'Penghuni kontrak'}
                  </span>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Riwayat rumah" description="Historical relasi penghuni-rumah mengacu ke tabel `house_residents`.">
              {residentHistory.length > 0 ? (
                <div className="timeline">
                  {residentHistory.map((item) => (
                    <article key={item.id} className="timeline__item">
                      <strong>{item.houseNumber}</strong>
                      <div className="muted">
                        {formatDateLong(item.startDate)} sampai {item.endDate ? formatDateLong(item.endDate) : 'sekarang'}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState title="Belum ada histori rumah" description="Penghuni ini belum pernah di-assign ke rumah." />
              )}
            </SectionCard>
          </>
        )
      }}
    />
  )
}
