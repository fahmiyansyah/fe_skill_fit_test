import { useMemo, useState } from 'react'
import { DataTable } from '../ui/DataTable'
import { EmptyState } from '../ui/EmptyState'
import { FieldRenderer } from '../ui/FieldRenderer'
import { SectionCard } from '../ui/SectionCard'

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
  onSave,
  renderDetails,
  searchKeys,
  selectedId,
  setSelectedId,
  title,
}) {
  const [query, setQuery] = useState('')
  const selectedItem = items.find((item) => item.id === selectedId) ?? null

  const filteredItems = useMemo(() => {
    if (!query) {
      return items
    }

    const lowered = query.toLowerCase()
    return items.filter((item) =>
      searchKeys.some((key) => String(item[key] ?? '').toLowerCase().includes(lowered)),
    )
  }, [items, query, searchKeys])

  return (
    <div className="page">
      <section className="section-card">
        <div className="section-card__header">
          <div>
            <h2 className="section-card__title">{title}</h2>
            <p className="section-card__description">{description}</p>
          </div>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => setSelectedId(null)}
          >
            Tambah baru
          </button>
        </div>
      </section>

      <div className="resource-layout">
        <SectionCard
          title="Daftar data"
          description="Tabel reusable ini siap dipakai ulang untuk resource lain."
        >
          <div className="toolbar">
            <input
              className="search-input"
              type="search"
              value={query}
              placeholder="Cari data..."
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          {filteredItems.length > 0 ? (
            <DataTable
              columns={columns}
              rows={filteredItems}
              selectedId={selectedId}
              onRowClick={(row) => setSelectedId(row.id)}
            />
          ) : (
            <EmptyState title="Data belum ada" description="Tambahkan data pertama dari panel kanan." />
          )}
        </SectionCard>

        <div className="resource-stack">
          <SectionCard
            title={selectedItem ? 'Edit data' : 'Tambah data'}
            description="Form renderer berbasis konfigurasi field."
          >
            <ResourceForm
              key={selectedItem?.id ?? 'new'}
              fields={fields}
              createEmptyValue={createEmptyValue}
              selectedItem={selectedItem}
              onSave={onSave}
            />
          </SectionCard>

          {renderDetails?.(selectedItem)}
        </div>
      </div>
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

  function handleSubmit(event) {
    event.preventDefault()
    onSave(formValues)
    if (!formValues.id) {
      setFormValues(buildInitialForm(fields, createEmptyValue, null))
    }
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
        <button
          type="button"
          className="button button--subtle"
          onClick={() => setFormValues(buildInitialForm(fields, createEmptyValue, selectedItem))}
        >
          Reset
        </button>
      </div>
    </form>
  )
}
