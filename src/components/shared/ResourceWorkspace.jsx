import { useState } from 'react'
import { DataTable } from '../ui/DataTable'
import { EmptyState } from '../ui/EmptyState'
import { FieldRenderer } from '../ui/FieldRenderer'
import { SectionCard } from '../ui/SectionCard'
import { SearchableSelect } from '../ui/SearchableSelect'
import { success, error } from '../../lib/notifications'

function buildInitialForm(fields, createEmptyValue, item) {
  if (item) {
    return item
  }

  if (createEmptyValue) {
    return createEmptyValue()
  }

  return fields.reduce((accumulator, field) => {
    accumulator[field.name] = field.type === 'checkbox' ? false : ''
    return accumulator
  }, {})
}

export function ResourceWorkspace({
  createEmptyValue,
  columns,
  description,
  fields,
  items,
  isTableLoading,
  onSave,
  onSearchChange,
  onSort,
  pagination,
  renderCreate,
  renderEdit,
  renderView,
  searchValue = '',
  selectedId,
  setSelectedId,
  sortBy,
  sortDirection,
  tableRows = items,
  title,
}) {
  const [mode, setMode] = useState('table')
  const selectedItem = items.find((item) => item.id === selectedId) ?? null

  function handleCreate() {
    setSelectedId(null)
    setMode('create')
  }

  function handleView(item) {
    setSelectedId(item.id)
    setMode('view')
  }

  function handleEdit() {
    if (selectedItem) {
      setMode('edit')
    }
  }

  function handleBack() {
    setMode('table')
  }

  return (
    <div className="page">
      <section className="section-card">
        <div className="section-card__header">
          <div>
            <h2 className="section-card__title">{title}</h2>
            <p className="section-card__description">{description}</p>
          </div>
          <div className="toolbar__actions">
            {mode === 'view' && selectedItem ? (
              <button type="button" className="button button--ghost" onClick={handleEdit}>
                Edit
              </button>
            ) : null}
            {mode !== 'table' ? (
              <button type="button" className="button button--subtle" onClick={handleBack}>
                Kembali
              </button>
            ) : null}
            <button type="button" className="button button--primary" onClick={handleCreate}>
              Tambah
            </button>
          </div>
        </div>
      </section>

      {mode === 'table' ? (
        <SectionCard title="Daftar data" description="Landing fitur menampilkan tabel utama.">
          <div className="toolbar">
            <input
              className="search-input"
              type="search"
              value={searchValue}
              placeholder="Cari data..."
              onChange={(event) => onSearchChange?.(event.target.value)}
            />
          </div>

          {tableRows.length > 0 ? (
            <DataTable
              columns={columns}
              rows={tableRows}
              selectedId={selectedId}
              onRowClick={handleView}
              onSort={onSort}
              sortBy={sortBy}
              sortDirection={sortDirection}
            />
          ) : (
            <EmptyState
              title={isTableLoading ? 'Memuat data' : 'Data belum ada'}
              description={isTableLoading ? 'Mengambil data dari server...' : 'Tambahkan data pertama dari mode create.'}
            />
          )}

          {pagination ? (
            <div className="pagination">
              <div className="pagination__meta">
                Halaman {pagination.currentPage} dari {pagination.lastPage} · Total {pagination.total}
              </div>
              <div className="pagination__actions">
                <SearchableSelect
                  className="pagination__select"
                  value={pagination.perPage}
                  options={[
                    { value: 10, label: '10' },
                    { value: 25, label: '25' },
                    { value: 50, label: '50' },
                  ]}
                  onChange={(nextValue) => pagination.onPerPageChange?.(Number(nextValue))}
                  placeholder="Pilih jumlah..."
                  searchPlaceholder="Cari jumlah data..."
                />
                <button
                  type="button"
                  className="button button--subtle"
                  disabled={pagination.currentPage <= 1}
                  onClick={() => pagination.onPageChange?.(pagination.currentPage - 1)}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="button button--subtle"
                  disabled={pagination.currentPage >= pagination.lastPage}
                  onClick={() => pagination.onPageChange?.(pagination.currentPage + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </SectionCard>
      ) : null}

      {mode === 'create' ? (
        renderCreate ? (
          renderCreate({ onBack: handleBack, onSave })
        ) : (
          <SectionCard title="Tambah data" description="Mode create dalam file yang sama.">
            <ResourceForm
              key="create"
              fields={fields}
              createEmptyValue={createEmptyValue}
              selectedItem={null}
              onSave={async (value) => {
                try {
                  await onSave(value)
                  success('Data berhasil disimpan')
                  handleBack()
                } catch (err) {
                  error(err.message || 'Gagal menyimpan data')
                }
              }}
            />
          </SectionCard>
        )
      ) : null}

      {mode === 'edit' ? (
        renderEdit && selectedItem ? (
          renderEdit({ item: selectedItem, onBack: handleBack, onSave })
        ) : (
          <SectionCard title="Edit data" description="Mode edit dalam file yang sama.">
            <ResourceForm
              key={selectedItem?.id ?? 'edit'}
              fields={fields}
              createEmptyValue={createEmptyValue}
              selectedItem={selectedItem}
              onSave={async (value) => {
                try {
                  await onSave(value)
                  success('Data berhasil diperbarui')
                  handleBack()
                } catch (err) {
                  error(err.message || 'Gagal memperbarui data')
                }
              }}
            />
          </SectionCard>
        )
      ) : null}

      {mode === 'view' ? (
        renderView?.({ item: selectedItem, onBack: handleBack, onEdit: handleEdit }) ?? (
          <EmptyState title="Data tidak ditemukan" description="Pilih ulang data dari tabel." />
        )
      ) : null}
    </div>
  )
}

function ResourceForm({ createEmptyValue, fields, onSave, selectedItem }) {
  const [formValues, setFormValues] = useState(() =>
    buildInitialForm(fields, createEmptyValue, selectedItem),
  )

  function handleFieldChange(name, value) {
    setFormValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    await onSave(formValues)
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <div className="form-grid">
        {fields.map((field) => (
          <FieldRenderer
            key={field.name}
            field={field}
            value={formValues[field.name]}
            onChange={(value) => handleFieldChange(field.name, value)}
          />
        ))}
      </div>

      <div className="chip-row">
        <button type="submit" className="button button--primary">
          Simpan
        </button>
      </div>
    </form>
  )
}
