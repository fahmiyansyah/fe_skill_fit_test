import { useMemo, useState } from 'react'
import { DataTable } from '../../components/ui/DataTable'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'

export function ExpensesPage({ db, saveExpense }) {
  const [mode, setMode] = useState('table')
  const [selectedExpenseId, setSelectedExpenseId] = useState(db.expenses[0]?.id ?? null)
  const [expenseForm, setExpenseForm] = useState({
    expenseCategoryId: String(db.expenseCategories[0]?.id ?? ''),
    expenseDate: '2026-06-04',
    amount: '',
    description: '',
    attachment: null,
  })

  const monthlyTotal = useMemo(
    () =>
      db.expenses
        .filter((item) => item.expenseDate.startsWith('2026-06'))
        .reduce((total, item) => total + item.amount, 0),
    [db.expenses],
  )

  const expenseRows = useMemo(
    () =>
      db.expenses
        .slice()
        .sort((left, right) => right.expenseDate.localeCompare(left.expenseDate))
        .map((expense) => ({
          ...expense,
          categoryName:
            db.expenseCategories.find((category) => category.id === expense.expenseCategoryId)?.name ?? '-',
        })),
    [db.expenseCategories, db.expenses],
  )

  const selectedExpense = expenseRows.find((item) => item.id === selectedExpenseId) ?? null

  async function handleSubmit(event) {
    event.preventDefault()
    await saveExpense(expenseForm)
    setExpenseForm({
      expenseCategoryId: String(db.expenseCategories[0]?.id ?? ''),
      expenseDate: '2026-06-04',
      amount: '',
      description: '',
      attachment: null,
    })
    setMode('table')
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
          <strong className="stat-value">{db.expenseCategories.filter((item) => item.isActive).length}</strong>
        </SectionCard>
        <SectionCard title="Pengeluaran bulan ini">
          <strong className="stat-value">{formatCurrency(monthlyTotal)}</strong>
        </SectionCard>
        <SectionCard title="Total transaksi">
          <strong className="stat-value">{db.expenses.length}</strong>
        </SectionCard>
      </div>

      {mode === 'table' ? (
        <SectionCard title="Daftar pengeluaran">
          <DataTable
            columns={[
              { key: 'expenseDate', label: 'Tanggal', render: (row) => formatDateLong(row.expenseDate) },
              { key: 'description', label: 'Deskripsi' },
              { key: 'categoryName', label: 'Kategori' },
              { key: 'amount', label: 'Jumlah', render: (row) => formatCurrency(row.amount) },
            ]}
            rows={expenseRows}
            selectedId={selectedExpenseId}
            onRowClick={(row) => {
              setSelectedExpenseId(row.id)
              setMode('view')
            }}
          />
        </SectionCard>
      ) : null}

      {mode === 'create' ? (
        <SectionCard title="Tambah pengeluaran" description="Mode create pengeluaran dalam file yang sama.">
          <form className="stack" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label className="field">
                <span className="field__label">Kategori</span>
                <select
                  className="select-control"
                  value={expenseForm.expenseCategoryId}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, expenseCategoryId: event.target.value }))}
                >
                  {db.expenseCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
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
                  value={expenseForm.amount}
                  onChange={(event) => setExpenseForm((current) => ({ ...current, amount: event.target.value }))}
                />
              </label>
              <label className="field">
                <span className="field__label">Lampiran</span>
                <input
                  className="field-control"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                  onChange={(event) => setExpenseForm((current) => ({ ...current, attachment: event.target.files?.[0] ?? null }))}
                />
                <span className="field__hint">
                  {expenseForm.attachment instanceof File
                    ? expenseForm.attachment.name
                    : 'Opsional. Akan di-upload ke backend jika dipilih.'}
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
              {db.expenseCategories.map((category) => (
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
