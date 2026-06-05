import { buildMonthKey, formatMonthYearLabel } from '../formatters'

function toNumber(value) {
  return Number(value ?? 0)
}

function toDateString(value) {
  if (!value) {
    return ''
  }

  return String(value).slice(0, 10)
}

export function normalizeResident(item) {
  return {
    id: item.id,
    fullName: item.full_name,
    ktpPhoto: item.ktp_photo ?? '',
    residentStatus: item.resident_status,
    phoneNumber: item.phone_number,
    isMarried: Boolean(item.is_married),
  }
}

export function normalizeUser(item) {
  return {
    id: item.id,
    name: item.name,
    email: item.email,
    role: item.role,
  }
}

export function normalizeHouse(item) {
  return {
    id: item.id,
    houseNumber: item.house_number,
    address: item.address ?? '',
    occupancyStatus: item.occupancy_status,
  }
}

export function normalizeHouseResident(item) {
  return {
    id: item.id,
    houseId: item.house_id,
    residentId: item.resident_id,
    startDate: toDateString(item.start_date),
    endDate: toDateString(item.end_date),
    isActive: Boolean(item.is_active),
    isHeadOfFamily: Boolean(item.is_head_of_family),
  }
}

export function normalizeFeeType(item) {
  return {
    id: item.id,
    name: item.name,
    amount: toNumber(item.amount),
    description: item.description ?? '',
    isActive: Boolean(item.is_active),
  }
}

export function normalizeExpenseCategory(item) {
  return {
    id: item.id,
    name: item.name,
    description: item.description ?? '',
    isActive: Boolean(item.is_active),
  }
}

export function normalizeExpense(item) {
  return {
    id: item.id,
    expenseCategoryId: item.expense_category_id,
    categoryName: item.category?.name ?? '',
    expenseDate: toDateString(item.expense_date),
    amount: toNumber(item.amount),
    description: item.description ?? '',
    attachment: item.attachment ?? '',
  }
}

export function normalizePayment(item) {
  return {
    id: item.id,
    residentId: item.resident_id,
    residentName: item.resident?.full_name ?? '',
    houseId: item.house_id,
    houseNumber: item.house?.house_number ?? '',
    paymentDate: toDateString(item.payment_date),
    totalPaid: toNumber(item.total_paid),
    paymentMethod: item.payment_method ?? '',
    notes: item.notes ?? '',
    allocations: (item.payment_details ?? []).map((detail) => ({
      id: detail.id,
      monthlyBillId: detail.monthly_bill_id,
      monthlyBillDetailId: detail.monthly_bill_detail_id,
      billMonth: Number(detail.monthly_bill?.bill_month ?? 0),
      billYear: Number(detail.monthly_bill?.bill_year ?? 0),
      billLabel: detail.monthly_bill
        ? formatMonthYearLabel(Number(detail.monthly_bill.bill_year), Number(detail.monthly_bill.bill_month))
        : `Bill #${detail.monthly_bill_id}`,
      feeTypeName: detail.monthly_bill_detail?.fee_type?.name ?? '-',
      amountPaid: toNumber(detail.amount_paid),
    })),
  }
}

export function normalizeMonthlyBill(item) {
  const billMonth = Number(item.bill_month)
  const billYear = Number(item.bill_year)
  const billLabel = formatMonthYearLabel(billYear, billMonth)

  const details = (item.details ?? []).map((detail) => {
    const paidAmount = toNumber(detail.paid_amount)
    const amount = toNumber(detail.amount)

    return {
      id: detail.id,
      monthlyBillId: item.id,
      feeTypeId: detail.fee_type_id,
      feeTypeName: detail.fee_type?.name ?? '-',
      houseId: item.house_id,
      houseNumber: item.house?.house_number ?? '-',
      residentId: item.resident_id,
      residentName: item.resident?.full_name ?? '-',
      payerName: item.resident?.full_name ?? '-',
      billMonth,
      billYear,
      billLabel,
      amount,
      paidAmount,
      remainingAmount: Math.max(amount - paidAmount, 0),
      status: detail.status,
      statusLabel: mapBillStatusLabel(detail.status),
    }
  })

  return {
    id: item.id,
    houseId: item.house_id,
    houseNumber: item.house?.house_number ?? '-',
    residentId: item.resident_id,
    residentName: item.resident?.full_name ?? '-',
    payerName: item.resident?.full_name ?? '-',
    billMonth,
    billYear,
    monthKey: buildMonthKey(billYear, billMonth),
    billLabel,
    totalAmount: toNumber(item.total_amount),
    paidAmount: toNumber(item.paid_amount),
    remainingAmount: toNumber(item.remaining_amount),
    status: item.status,
    statusLabel: mapBillStatusLabel(item.status),
    details,
  }
}

export function mapBillStatusLabel(status) {
  if (status === 'paid') {
    return 'Lunas'
  }

  if (status === 'partial') {
    return 'Sebagian'
  }

  return 'Belum lunas'
}

export function normalizeMonthlyDetail(item) {
  const monthKey = buildMonthKey(item.year, item.month)

  return {
    incomeEntries: (item.payments ?? []).map((payment) => ({
      id: payment.id,
      residentId: payment.resident_id,
      houseId: payment.house_id,
      paymentDate: toDateString(payment.payment_date),
      totalPaid: toNumber(payment.total_paid),
      paymentMethod: payment.payment_method ?? '',
      notes: payment.notes ?? '',
    })),
    expenseEntries: (item.expenses ?? []).map((expense) => ({
      id: expense.id,
      expenseCategoryId: expense.expense_category_id,
      categoryName: expense.category?.name ?? '',
      expenseDate: toDateString(expense.expense_date),
      amount: toNumber(expense.amount),
      description: expense.description ?? '',
      attachment: expense.attachment ?? '',
    })),
    bills: [],
    totalIncome: toNumber(item.totals?.income),
    totalExpense: toNumber(item.totals?.expense),
    monthKey,
  }
}

export function buildDb(resources) {
  return {
    users: (resources.users ?? []).map(normalizeUser),
    residents: (resources.residents ?? []).map(normalizeResident),
    houses: (resources.houses ?? []).map(normalizeHouse),
    houseResidents: (resources.houseResidents ?? []).map(normalizeHouseResident),
    feeTypes: (resources.feeTypes ?? []).map(normalizeFeeType),
    expenseCategories: (resources.expenseCategories ?? []).map(normalizeExpenseCategory),
    expenses: (resources.expenses ?? []).map(normalizeExpense),
    payments: (resources.payments ?? []).map(normalizePayment),
  }
}
