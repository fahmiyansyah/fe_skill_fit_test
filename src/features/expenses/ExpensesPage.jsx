import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../../components/ui/DataTable'
import { SearchableSelect } from '../../components/ui/SearchableSelect'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'
import { normalizeExpense, normalizeExpenseCategory } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'
import { error, success } from '../../lib/notifications'

export function ExpensesPage({ dataVersion, saveExpense }) {
  const [mode, setMode] = useState('table')
  const [selectedExpenseId, setSelectedExpenseId] = useState(null)
  const [expenseForm, setExpenseForm] = useState({
    expenseCategoryId: '',
    expenseDate: '2026-06-04',
    amount: '',
    description: '',
    attachment: null,
  })

  const expensesTable = usePaginatedCollection({
    endpoint: '/expenses',
    extraParams: { with: 'category' },
    initialSortBy: 'expense_date',
    initialSortDirection: 'desc',
    mapItem: normalizeExpense,
    refreshKey: dataVersion,
  })
  const categoriesTable = usePaginatedCollection({
    endpoint: '/expense-categories',
    initialPerPage: 100,
    initialSortBy: 'name',
    initialSortDirection: 'asc',
    mapItem: normalizeExpenseCategory,
    refreshKey: dataVersion,
  })

  const monthlyTotal = useMemo(
    () =>
      expensesTable.rows
        .filter((item) => item.expenseDate.startsWith('2026-06'))
        .reduce((total, item) => total + item.amount, 0),
    [expensesTable.rows],
  )

  const selectedExpense = expensesTable.rows.find((item) => item.id === selectedExpenseId) ?? null
  const resolvedExpenseCategoryId = expenseForm.expenseCategoryId || String(categoriesTable.rows[0]?.id ?? '')

  useEffect(() => {
    if (expenseForm.expenseCategoryId || categoriesTable.rows.length === 0) {
      return
    }

    setExpenseForm((current) => ({
      ...current,
      expenseCategoryId: String(categoriesTable.rows[0].id),
    }))
  }, [categoriesTable.rows, expenseForm.expenseCategoryId])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!resolvedExpenseCategoryId) {
      error('Kategori pengeluaran belum tersedia.')
      return
    }

    try {
      await saveExpense({
        ...expenseForm,
        expenseCategoryId: resolvedExpenseCategoryId,
      })
      success('Pengeluaran berhasil disimpan')
      setSelectedExpenseId(null)
      setExpenseForm({
        expenseCategoryId: String(categoriesTable.rows[0]?.id ?? ''),
        expenseDate: '2026-06-04',
        amount: '',
        description: '',
        attachment: null,
      })
      setMode('table')
    } catch (err) {
      error(err.message || 'Gagal menyimpan pengeluaran')
    }
  }

  return (
    <div className="page">
      <section className="section-card">
        <div className="section-card__header">
          <div>
            <h2 className="section-card__title">Pengeluaran</h2>
            <p className="section-card__description">Landing fitur menampilkan tabel pengeluaran.</p>
          </div>
          <div className="toolbar__actions">
            {mode !== 'table' ? (
              <button type="button" className="button button--subtle" onClick={() => setMode('table')}>
                Kembali
              </button>
            ) : null}
            <button type="button" className="button button--primary" onClick={() => setMode('create')}>
              Tambah
            </button>
          </div>
        </div>
      </section>

      <div className="grid-three">
        <SectionCard title="Kategori aktif">
          <strong className="stat-value">{categoriesTable.rows.filter((item) => item.isActive).length}</strong>
        </SectionCard>
        <SectionCard title="Pengeluaran bulan ini">
          <strong className="stat-value">{formatCurrency(monthlyTotal)}</strong>
        </SectionCard>
        <SectionCard title="Total transaksi">
          <strong className="stat-value">{expensesTable.meta.total}</strong>
        </SectionCard>
      </div>

      {mode === 'table' ? (
        <SectionCard title="Daftar pengeluaran">
          <div className="toolbar">
            <input
              className="search-input"
              type="search"
              value={expensesTable.search}
              placeholder="Cari pengeluaran..."
              onChange={(event) => expensesTable.setSearch(event.target.value)}
            />
          </div>
          <DataTable
            columns={[
              { key: 'expenseDate', label: 'Tanggal', sortKey: 'expense_date', render: (row) => formatDateLong(row.expenseDate) },
              { key: 'description', label: 'Deskripsi', sortKey: 'description' },
              { key: 'categoryName', label: 'Kategori', sortKey: 'category_name' },
              { key: 'amount', label: 'Jumlah', sortKey: 'amount', render: (row) => formatCurrency(row.amount) },
            ]}
            rows={expensesTable.rows}
            selectedId={selectedExpenseId}
            onSort={expensesTable.handleSort}
            onRowClick={(row) => {
              setSelectedExpenseId(row.id)
              setMode('view')
            }}
            sortBy={expensesTable.sortBy}
            sortDirection={expensesTable.sortDirection}
          />
          <div className="pagination">
            <div className="pagination__meta">
              Halaman {expensesTable.meta.currentPage} dari {expensesTable.meta.lastPage} · Total {expensesTable.meta.total}
            </div>
              <div className="pagination__actions">
              <SearchableSelect
                className="pagination__select"
                value={expensesTable.meta.perPage}
                options={[
                  { value: 10, label: '10' },
                  { value: 25, label: '25' },
                  { value: 50, label: '50' },
                ]}
                onChange={(nextValue) => expensesTable.setPerPage(Number(nextValue))}
                searchPlaceholder="Cari jumlah data..."
              />
              <button
                type="button"
                className="button button--subtle"
                disabled={expensesTable.meta.currentPage <= 1}
                onClick={() => expensesTable.setPage(expensesTable.meta.currentPage - 1)}
              >
                Prev
              </button>
              <button
                type="button"
                className="button button--subtle"
                disabled={expensesTable.meta.currentPage >= expensesTable.meta.lastPage}
                onClick={() => expensesTable.setPage(expensesTable.meta.currentPage + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </SectionCard>
      ) : null}

      {mode === 'create' ? (
        <SectionCard title="Tambah pengeluaran" description="Mode create pengeluaran dalam file yang sama.">
          <form className="stack" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label className="field">
                <span className="field__label">Kategori</span>
                <SearchableSelect
                  value={resolvedExpenseCategoryId}
                  options={categoriesTable.rows.map((category) => ({
                    value: category.id,
                    label: category.name,
                  }))}
                  onChange={(nextValue) => setExpenseForm((current) => ({ ...current, expenseCategoryId: nextValue }))}
                  searchPlaceholder="Cari kategori..."
                />
              </label>
              <label className="field">
                <span className="field__label">Tanggal</span>
                <input
                  className="field-control"
                  type="date"
                  value={expenseForm.expenseDate}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, expenseDate: event.target.value }))}
                />
              </label>
              <label className="field">
                <span className="field__label">Jumlah</span>
                <input
                  className="field-control"
                  type="number"
                  min="0"
                  step="0.01"
                  value={expenseForm.amount}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, amount: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span className="field__label">Lampiran (Opsional)</span>
                <input
                  className="field-control"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                  onChange={(event) => setExpenseForm((current) => ({ ...current, attachment: event.target.files?.[0] ?? null }))}
                />
                <span className="field__hint">
                  {expenseForm.attachment instanceof File
                    ? expenseForm.attachment.name
                    : '-'}
                </span>
              </label>
              <label className="field field--full">
                <span className="field__label">Deskripsi</span>
                <textarea
                  className="textarea-control"
                  value={expenseForm.description}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, description: event.target.value }))}
                />
              </label>
            </div>
            <button type="submit" className="button button--primary">Simpan</button>
          </form>
        </SectionCard>
      ) : null}

      {mode === 'view' && selectedExpense ? (
        <SectionCard title="Detail pengeluaran" description="Mode view pengeluaran.">
          <div className="detail-grid">
            <DetailItem label="Tanggal" value={formatDateLong(selectedExpense.expenseDate)} />
            <DetailItem label="Kategori" value={selectedExpense.categoryName} />
            <DetailItem label="Jumlah" value={formatCurrency(selectedExpense.amount)} />
            <DetailItem label="Lampiran" value={selectedExpense.attachment || '-'} />
            <DetailItem label="Deskripsi" value={selectedExpense.description} />
          </div>
          <div className="stack">
            <h3 className="section-card__title section-card__title--small">Kategori tersedia</h3>
            <div className="chip-row">
              {categoriesTable.rows.map((category) => (
                <StatusBadge key={category.id} status={category.isActive ? 'active' : 'inactive'}>
                  {category.name}
                </StatusBadge>
              ))}
            </div>
          </div>
        </SectionCard>
      ) : null}
    </div>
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
