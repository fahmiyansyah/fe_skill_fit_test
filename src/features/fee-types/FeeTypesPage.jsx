import { useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency } from '../../lib/formatters'

const feeTypeFields = [
  { name: 'id', type: 'hidden' },
  { name: 'name', label: 'Nama iuran', placeholder: 'Satpam' },
  { name: 'amount', label: 'Nominal', type: 'number', placeholder: '100000' },
  {
    name: 'description',
    label: 'Deskripsi',
    type: 'textarea',
    fullWidth: true,
    placeholder: 'Penjelasan singkat iuran',
  },
  {
    name: 'isActive',
    label: 'Status',
    type: 'checkbox',
    checkedLabel: 'Aktif',
    uncheckedLabel: 'Nonaktif',
    fullWidth: true,
  },
]

export function FeeTypesPage({ db, saveFeeType }) {
  const [selectedFeeTypeId, setSelectedFeeTypeId] = useState(db.feeTypes[0]?.id ?? null)

  return (
    <ResourceWorkspace
      title="Master Fee Type"
      description="Iuran aktif di sini dipakai backend saat generate billing bulanan."
      items={db.feeTypes}
      fields={feeTypeFields}
      columns={[
        { key: 'name', label: 'Nama iuran' },
        { key: 'amount', label: 'Nominal', render: (row) => formatCurrency(row.amount) },
        {
          key: 'isActive',
          label: 'Status',
          render: (row) => (
            <StatusBadge status={row.isActive ? 'active' : 'inactive'}>
              {row.isActive ? 'Aktif' : 'Nonaktif'}
            </StatusBadge>
          ),
        },
      ]}
      selectedId={selectedFeeTypeId}
      setSelectedId={setSelectedFeeTypeId}
      searchKeys={['name', 'description']}
      createEmptyValue={() => ({
        name: '',
        amount: '',
        description: '',
        isActive: true,
      })}
      onSave={saveFeeType}
      renderView={({ item }) => {
        if (!item) {
          return null
        }

        return (
          <SectionCard title="Detail fee type" description="Komponen tagihan yang dikelola dari backend.">
            <div className="detail-grid">
              <DetailItem label="Nama" value={item.name} />
              <DetailItem label="Nominal" value={formatCurrency(item.amount)} />
              <DetailItem label="Status" value={item.isActive ? 'Aktif' : 'Nonaktif'} />
              <DetailItem label="Deskripsi" value={item.description || '-'} />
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
