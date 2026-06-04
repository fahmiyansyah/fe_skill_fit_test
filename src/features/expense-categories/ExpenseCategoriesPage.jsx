import { useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'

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

export function ExpenseCategoriesPage({ db, saveExpenseCategory }) {
  const [selectedCategoryId, setSelectedCategoryId] = useState(db.expenseCategories[0]?.id ?? null)

  return (
    <ResourceWorkspace
      title="Master Expense Category"
      description="Kategori ini dipakai saat input pengeluaran operasional, perbaikan, dan biaya lain."
      items={db.expenseCategories}
      fields={expenseCategoryFields}
      columns={[
        { key: 'name', label: 'Nama kategori' },
        { key: 'description', label: 'Deskripsi' },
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
      selectedId={selectedCategoryId}
      setSelectedId={setSelectedCategoryId}
      searchKeys={['name', 'description']}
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
