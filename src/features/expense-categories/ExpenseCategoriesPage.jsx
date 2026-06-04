import { useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { normalizeExpenseCategory } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'

const expenseCategoryFields = [
  { name: 'id', type: 'hidden' },
  { name: 'name', label: 'Nama kategori', placeholder: 'Gaji Satpam' },
  {
    name: 'description',
    label: 'Deskripsi',
    type: 'textarea',
    fullWidth: true,
    placeholder: 'Penjelasan kategori pengeluaran',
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

export function ExpenseCategoriesPage({ dataVersion, saveExpenseCategory }) {
  const [selectedCategoryId, setSelectedCategoryId] = useState(null)
  const categoriesTable = usePaginatedCollection({
    endpoint: '/expense-categories',
    initialSortBy: 'name',
    initialSortDirection: 'asc',
    mapItem: normalizeExpenseCategory,
    refreshKey: dataVersion,
  })

  return (
    <ResourceWorkspace
      title="Master Expense Category"
      description="Kategori ini dipakai saat input pengeluaran operasional, perbaikan, dan biaya lain."
      items={categoriesTable.rows}
      isTableLoading={categoriesTable.isLoading}
      fields={expenseCategoryFields}
      columns={[
        { key: 'name', label: 'Nama kategori', sortKey: 'name' },
        { key: 'description', label: 'Deskripsi', sortKey: 'description' },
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
      onSearchChange={categoriesTable.setSearch}
      selectedId={selectedCategoryId}
      setSelectedId={setSelectedCategoryId}
      onSort={categoriesTable.handleSort}
      pagination={{
        currentPage: categoriesTable.meta.currentPage,
        lastPage: categoriesTable.meta.lastPage,
        perPage: categoriesTable.meta.perPage,
        total: categoriesTable.meta.total,
        onPageChange: categoriesTable.setPage,
        onPerPageChange: categoriesTable.setPerPage,
      }}
      searchValue={categoriesTable.search}
      sortBy={categoriesTable.sortBy}
      sortDirection={categoriesTable.sortDirection}
      tableRows={categoriesTable.rows}
      createEmptyValue={() => ({
        name: '',
        description: '',
        isActive: true,
      })}
      onSave={saveExpenseCategory}
      renderView={({ item }) => {
        if (!item) {
          return null
        }

        return (
          <SectionCard title="Detail kategori" description="Data kategori pengeluaran dari backend.">
            <div className="detail-grid">
              <DetailItem label="Nama" value={item.name} />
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
