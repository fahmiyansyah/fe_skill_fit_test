import { buildMonthKey, formatMonthYearLabel, getMonthKeyFromDate, isDateWithinRange } from './formatters'

export function getActiveHouseAssignments(db) {
  return db.houseResidents
    .filter((item) => item.isActive)
    .map((item) => {
      const house = db.houses.find((houseEntry) => houseEntry.id === item.houseId)
      const resident = db.residents.find((residentEntry) => residentEntry.id === item.residentId)

      return {
        ...item,
        houseNumber: house?.houseNumber ?? '-',
        residentName: resident?.fullName ?? '-',
        residentStatus: resident?.residentStatus ?? 'contract',
      }
    })
    .sort((left, right) => {
      if (left.houseNumber !== right.houseNumber) {
        return left.houseNumber.localeCompare(right.houseNumber)
      }

      if (left.isHeadOfFamily !== right.isHeadOfFamily) {
        return left.isHeadOfFamily ? -1 : 1
      }

      return left.residentName.localeCompare(right.residentName)
    })
}

export function getHouseResidentHistory(db) {
  return db.houseResidents
    .map((item) => {
      const house = db.houses.find((houseEntry) => houseEntry.id === item.houseId)
      const resident = db.residents.find((residentEntry) => residentEntry.id === item.residentId)

      return {
        ...item,
        houseNumber: house?.houseNumber ?? '-',
        residentName: resident?.fullName ?? '-',
        residentStatus: resident?.residentStatus ?? 'contract',
      }
    })
    .sort((left, right) => right.startDate.localeCompare(left.startDate))
}

function generateMonthlyBillId(houseId, month) {
  return Number(`${houseId}${String(month).padStart(2, '0')}`)
}

export function generateBillingRecords(db, year) {
  const monthlyBills = []
  const billDetails = []

  db.houses.forEach((house) => {
    const houseAssignments = db.houseResidents.filter((item) => item.houseId === house.id)

    for (let month = 1; month <= 12; month += 1) {
      const activeAssignment = houseAssignments.find((assignment) =>
        isDateWithinRange({
          startDate: assignment.startDate,
          endDate: assignment.endDate,
          year,
          month,
        }),
      )

      if (!activeAssignment) {
        continue
      }

      const resident = db.residents.find((item) => item.id === activeAssignment.residentId)
      const billId = generateMonthlyBillId(house.id, month)
      const details = db.feeTypes.map((feeType) => ({
        id: Number(`${billId}${feeType.id}`),
        monthlyBillId: billId,
        feeTypeId: feeType.id,
        feeTypeName: feeType.name,
        houseId: house.id,
        houseNumber: house.houseNumber,
        residentId: resident.id,
        residentName: resident.fullName,
        billMonth: month,
        billYear: year,
        billLabel: formatMonthYearLabel(year, month),
        amount: feeType.amount,
      }))

      const detailsWithPayment = details.map((detail) => {
        const paidAmount = db.payments.reduce((total, payment) => {
          const allocation = payment.allocations.find(
            (item) => item.monthlyBillDetailId === detail.id,
          )

          return total + (allocation?.amountPaid ?? 0)
        }, 0)

        const remainingAmount = Math.max(detail.amount - paidAmount, 0)

        return {
          ...detail,
          paidAmount,
          remainingAmount,
          status: remainingAmount === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid',
          statusLabel:
            remainingAmount === 0 ? 'Lunas' : paidAmount > 0 ? 'Sebagian' : 'Belum lunas',
        }
      })

      const totalAmount = detailsWithPayment.reduce((total, item) => total + item.amount, 0)
      const paidAmount = detailsWithPayment.reduce((total, item) => total + item.paidAmount, 0)
      const remainingAmount = Math.max(totalAmount - paidAmount, 0)

      monthlyBills.push({
        id: billId,
        houseId: house.id,
        houseNumber: house.houseNumber,
        residentId: resident.id,
        residentName: resident.fullName,
        billMonth: month,
        billYear: year,
        billLabel: formatMonthYearLabel(year, month),
        totalAmount,
        paidAmount,
        remainingAmount,
        status: remainingAmount === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid',
        statusLabel:
          remainingAmount === 0 ? 'Lunas' : paidAmount > 0 ? 'Sebagian' : 'Belum lunas',
      })

      billDetails.push(...detailsWithPayment)
    }
  })

  return { monthlyBills, billDetails }
}

export function computeOutstandingBillDetails(billingRecords) {
  return billingRecords.billDetails
    .filter((item) => item.remainingAmount > 0)
    .sort((left, right) => {
      if (left.billYear !== right.billYear) {
        return left.billYear - right.billYear
      }
      return left.billMonth - right.billMonth
    })
}

export function computeMonthlyFinanceSeries(db, billingRecords, year) {
  let runningBalance = 0

  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    const monthKey = buildMonthKey(year, month)
    const income = db.payments
      .filter((payment) => getMonthKeyFromDate(payment.paymentDate) === monthKey)
      .reduce((total, item) => total + item.totalPaid, 0)
    const expense = db.expenses
      .filter((entry) => getMonthKeyFromDate(entry.expenseDate) === monthKey)
      .reduce((total, item) => total + item.amount, 0)
    runningBalance += income - expense

    return {
      monthKey,
      income,
      expense,
      balance: runningBalance,
      billed: billingRecords.monthlyBills
        .filter((bill) => bill.billMonth === month)
        .reduce((total, item) => total + item.totalAmount, 0),
    }
  })
}

export function computeDashboardMetrics({
  activeAssignments,
  houses,
  monthlyFinanceSeries,
  outstandingBillDetails,
  paymentEntries,
  residents,
}) {
  const totalIncome = monthlyFinanceSeries.reduce((total, item) => total + item.income, 0)
  const totalExpense = monthlyFinanceSeries.reduce((total, item) => total + item.expense, 0)
  const runningBalance = totalIncome - totalExpense

  return {
    totalIncome,
    totalExpense,
    runningBalance,
    occupiedHouses: new Set(activeAssignments.map((assignment) => assignment.houseId)).size,
    totalHouses: houses.length,
    occupancyRate: Math.round((new Set(activeAssignments.map((assignment) => assignment.houseId)).size / houses.length) * 100),
    totalOutstanding: outstandingBillDetails.reduce((total, item) => total + item.remainingAmount, 0),
    outstandingCount: outstandingBillDetails.length,
    averageMonthlyIncome: Math.round(totalIncome / Math.max(monthlyFinanceSeries.length, 1)),
    latestPayments: paymentEntries
      .slice()
      .sort((left, right) => right.paymentDate.localeCompare(left.paymentDate))
      .slice(0, 4)
      .map((payment) => {
        const house = houses.find((item) => item.id === payment.houseId)
        const resident = residents.find((item) => item.id === payment.residentId)
        return {
          ...payment,
          houseNumber: house?.houseNumber ?? '-',
          residentName: resident?.fullName ?? '-',
        }
      }),
    totalResidents: residents.length,
  }
}
