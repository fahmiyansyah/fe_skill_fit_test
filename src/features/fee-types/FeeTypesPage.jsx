import { useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency } from '../../lib/formatters'
import { normalizeFeeType } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'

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

export function FeeTypesPage({ dataVersion, saveFeeType }) {
  const [selectedFeeTypeId, setSelectedFeeTypeId] = useState(null)
  const feeTypesTable = usePaginatedCollection({
    endpoint: '/fee-types',
    initialSortBy: 'name',
    initialSortDirection: 'asc',
    mapItem: normalizeFeeType,
    refreshKey: dataVersion,
  })

  return (
    <ResourceWorkspace
      title="Master Fee Type"
      description="Iuran aktif di sini dipakai backend saat generate billing bulanan."
      items={feeTypesTable.rows}
      isTableLoading={feeTypesTable.isLoading}
      fields={feeTypeFields}
      columns={[
        { key: 'name', label: 'Nama iuran', sortKey: 'name' },
        { key: 'amount', label: 'Nominal', sortKey: 'amount', render: (row) => formatCurrency(row.amount) },
        {
          key: 'isActive',
          label: 'Status',
          sortKey: 'is_active',
          render: (row) => (
            <StatusBadge status={row.isActive ? 'active' : 'inactive'}>
              {row.isActive ? 'Aktif' : 'Nonaktif'}
            </StatusBadge>
          ),
        },
      ]}
      onSearchChange={feeTypesTable.setSearch}
      selectedId={selectedFeeTypeId}
      setSelectedId={setSelectedFeeTypeId}
      onSort={feeTypesTable.handleSort}
      pagination={{
        currentPage: feeTypesTable.meta.currentPage,
        lastPage: feeTypesTable.meta.lastPage,
        perPage: feeTypesTable.meta.perPage,
        total: feeTypesTable.meta.total,
        onPageChange: feeTypesTable.setPage,
        onPerPageChange: feeTypesTable.setPerPage,
      }}
      searchValue={feeTypesTable.search}
      sortBy={feeTypesTable.sortBy}
      sortDirection={feeTypesTable.sortDirection}
      tableRows={feeTypesTable.rows}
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
