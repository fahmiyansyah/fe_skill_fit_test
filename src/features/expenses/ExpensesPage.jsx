import { useMemo, useState } from 'react'
import { FieldRenderer } from '../../components/ui/FieldRenderer'
import { MetricCard } from '../../components/ui/MetricCard'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'

const categoryFields = [
  { name: 'id', type: 'hidden' },
  { name: 'name', label: 'Nama kategori', placeholder: 'Contoh: Operasional' },
  { name: 'description', label: 'Deskripsi', type: 'textarea', fullWidth: true },
  { name: 'isActive', label: 'Kategori aktif', type: 'checkbox', checkedLabel: 'Aktif', uncheckedLabel: 'Nonaktif', fullWidth: true },
]

export function ExpensesPage({ db, saveExpense, saveExpenseCategory }) {
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '', isActive: true })
  const [expenseForm, setExpenseForm] = useState({
    expenseCategoryId: String(db.expenseCategories[0]?.id ?? ''),
    expenseDate: '2026-06-04',
    amount: '',
    description: '',
    attachment: '',
  })

  const monthlyTotal = useMemo(() => {
    return db.expenses
      .filter((item) => item.expenseDate.startsWith('2026-06'))
      .reduce((total, item) => total + item.amount, 0)
  }, [db.expenses])

  function updateCategoryField(name, value) {
    setCategoryForm((current) => ({ ...current, [name]: value }))
  }

  function updateExpenseField(name, value) {
    setExpenseForm((current) => ({ ...current, [name]: value }))
  }

  function handleCategorySubmit(event) {
    event.preventDefault()
    saveExpenseCategory(categoryForm)
    setCategoryForm({ name: '', description: '', isActive: true })
  }

  function handleExpenseSubmit(event) {
    event.preventDefault()
    saveExpense(expenseForm)
    setExpenseForm({
      expenseCategoryId: String(db.expenseCategories[0]?.id ?? ''),
      expenseDate: '2026-06-04',
      amount: '',
      description: '',
      attachment: '',
    })
  }

  return (
    <div className="page">
      <section className="section-card">
        <div className="section-card__header">
          <div>
            <h2 className="section-card__title">Pengeluaran dan kategori biaya</h2>
            <p className="section-card__description">
              Struktur ini dipisah supaya kategori bisa menjadi master CRUD sendiri saat API backend dibuat.
            </p>
          </div>
        </div>
      </section>

      <div className="grid-three">
        <MetricCard label="Kategori aktif" value={db.expenseCategories.filter((item) => item.isActive).length} />
        <MetricCard label="Pengeluaran bulan ini" value={formatCurrency(monthlyTotal)} />
        <MetricCard label="Total transaksi biaya" value={db.expenses.length} />
      </div>

      <div className="grid-two">
        <SectionCard title="Kategori pengeluaran" description="Master data untuk kebutuhan expense CRUD.">
          <form className="stack" onSubmit={handleCategorySubmit}>
            <div className="form-grid">
              {categoryFields
                .filter((field) => field.type !== 'hidden')
                .map((field) => (
                  <FieldRenderer
                    key={field.name}
                    field={field}
                    value={categoryForm[field.name]}
                    onChange={(value) => updateCategoryField(field.name, value)}
                  />
                ))}
            </div>
            <button type="submit" className="button button--primary">Simpan kategori</button>
          </form>

          <div className="list">
            {db.expenseCategories.map((category) => (
              <article key={category.id} className="list-item">
                <div className="split-line">
                  <div>
                    <h3 className="list-item__title">{category.name}</h3>
                    <div className="list-item__meta">{category.description}</div>
                  </div>
                  <StatusBadge status={category.isActive ? 'active' : 'inactive'}>
                    {category.isActive ? 'Aktif' : 'Nonaktif'}
                  </StatusBadge>
                </div>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Input pengeluaran" description="Form transaksi biaya yang reusable untuk endpoint `expenses`.">
          <form className="stack" onSubmit={handleExpenseSubmit}>
            <div className="form-grid">
              <FieldRenderer
                field={{
                  name: 'expenseCategoryId',
                  label: 'Kategori',
                  type: 'select',
                  options: db.expenseCategories.map((item) => ({ value: String(item.id), label: item.name })),
                }}
                value={expenseForm.expenseCategoryId}
                onChange={(value) => updateExpenseField('expenseCategoryId', value)}
              />
              <FieldRenderer
                field={{ name: 'expenseDate', label: 'Tanggal', type: 'date' }}
                value={expenseForm.expenseDate}
                onChange={(value) => updateExpenseField('expenseDate', value)}
              />
              <FieldRenderer
                field={{ name: 'amount', label: 'Jumlah', type: 'number', placeholder: '2500000' }}
                value={expenseForm.amount}
                onChange={(value) => updateExpenseField('amount', value)}
              />
              <FieldRenderer
                field={{ name: 'attachment', label: 'Lampiran', placeholder: 'invoice-juni.pdf' }}
                value={expenseForm.attachment}
                onChange={(value) => updateExpenseField('attachment', value)}
              />
              <FieldRenderer
                field={{ name: 'description', label: 'Deskripsi', type: 'textarea', fullWidth: true }}
                value={expenseForm.description}
                onChange={(value) => updateExpenseField('description', value)}
              />
            </div>
            <button type="submit" className="button button--primary">Catat pengeluaran</button>
          </form>
        </SectionCard>
      </div>

      <SectionCard title="Riwayat pengeluaran" description="Detail pengeluaran per transaksi.">
        <div className="list">
          {db.expenses
            .slice()
            .sort((left, right) => right.expenseDate.localeCompare(left.expenseDate))
            .map((expense) => {
              const category = db.expenseCategories.find((item) => item.id === expense.expenseCategoryId)
              return (
                <article key={expense.id} className="list-item">
                  <div className="split-line">
                    <div>
                      <h3 className="list-item__title">{expense.description}</h3>
                      <div className="list-item__meta">
                        {formatDateLong(expense.expenseDate)} · {category?.name ?? 'Kategori tidak diketahui'}
                      </div>
                    </div>
                    <strong>{formatCurrency(expense.amount)}</strong>
                  </div>
                  <div className="muted">Lampiran: {expense.attachment}</div>
                </article>
              )
            })}
        </div>
      </SectionCard>
    </div>
  )
}
