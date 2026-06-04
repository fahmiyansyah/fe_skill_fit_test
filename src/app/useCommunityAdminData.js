import { useMemo, useState } from 'react'
import { createCrudResource } from '../lib/api/createCrudResource'
import { createLifecycleManager } from '../lib/api/createLifecycleManager'
import { computeDashboardMetrics, computeMonthlyFinanceSeries, computeOutstandingBillDetails, generateBillingRecords, getActiveHouseAssignments, getHouseResidentHistory } from '../lib/billing'
import { formatCurrency, getMonthKeyFromDate, parseMonthKey } from '../lib/formatters'
import { createInitialData } from '../data/seed'

const resourceHooks = createLifecycleManager()

resourceHooks.register('houses', 'afterUpdate', ({ nextData, payload }) => {
  if (payload.houseId == null || payload.occupancyStatus == null) {
    return nextData
  }

  return {
    ...nextData,
    houses: nextData.houses.map((house) =>
      house.id === payload.houseId
        ? { ...house, occupancyStatus: payload.occupancyStatus }
        : house,
    ),
  }
})

export function useCommunityAdminData() {
  const [db, setDb] = useState(createInitialData)
  const [activePage, setActivePage] = useState('dashboard')
  const [selectedYear, setSelectedYear] = useState(2026)
  const [selectedMonthKey, setSelectedMonthKey] = useState('2026-06')

  const residentsCrud = useMemo(
    () =>
      createCrudResource({
        resourceName: 'residents',
        setData: setDb,
        hooks: resourceHooks,
      }),
    [],
  )

  const housesCrud = useMemo(
    () =>
      createCrudResource({
        resourceName: 'houses',
        setData: setDb,
        hooks: resourceHooks,
      }),
    [],
  )

  const expensesCrud = useMemo(
    () =>
      createCrudResource({
        resourceName: 'expenses',
        setData: setDb,
        hooks: resourceHooks,
      }),
    [],
  )

  const expenseCategoriesCrud = useMemo(
    () =>
      createCrudResource({
        resourceName: 'expenseCategories',
        setData: setDb,
        hooks: resourceHooks,
      }),
    [],
  )

  const activeAssignments = useMemo(() => getActiveHouseAssignments(db), [db])
  const houseHistories = useMemo(() => getHouseResidentHistory(db), [db])
  const billingRecords = useMemo(
    () => generateBillingRecords(db, selectedYear),
    [db, selectedYear],
  )
  const outstandingBillDetails = useMemo(
    () => computeOutstandingBillDetails(billingRecords),
    [billingRecords],
  )
  const monthlyFinanceSeries = useMemo(
    () => computeMonthlyFinanceSeries(db, billingRecords, selectedYear),
    [db, billingRecords, selectedYear],
  )
  const dashboardMetrics = useMemo(
    () =>
      computeDashboardMetrics({
        houses: db.houses,
        residents: db.residents,
        activeAssignments,
        monthlyFinanceSeries,
        outstandingBillDetails,
        payments: db.payments,
      }),
    [db.houses, db.payments, db.residents, activeAssignments, monthlyFinanceSeries, outstandingBillDetails],
  )

  const monthlyDetail = useMemo(() => {
    const { year, month } = parseMonthKey(selectedMonthKey)
    const incomeEntries = db.payments.filter(
      (payment) => getMonthKeyFromDate(payment.paymentDate) === selectedMonthKey,
    )
    const expenseEntries = db.expenses.filter(
      (expense) => getMonthKeyFromDate(expense.expenseDate) === selectedMonthKey,
    )
    const bills = billingRecords.monthlyBills.filter(
      (bill) => bill.billMonth === month && bill.billYear === year,
    )

    return {
      incomeEntries,
      expenseEntries,
      bills,
      totalIncome: incomeEntries.reduce((total, item) => total + item.totalPaid, 0),
      totalExpense: expenseEntries.reduce((total, item) => total + item.amount, 0),
    }
  }, [billingRecords.monthlyBills, db.expenses, db.payments, selectedMonthKey])

  const shellSummary = {
    occupiedHouses: dashboardMetrics.occupiedHouses,
    totalResidents: db.residents.length,
    activeYear: selectedYear,
    cashBalance: formatCurrency(dashboardMetrics.runningBalance),
  }

  function saveResident(payload) {
    if (payload.id) {
      residentsCrud.update(payload.id, payload)
      return
    }

    residentsCrud.create(payload)
  }

  function saveHouse(payload) {
    if (payload.id) {
      housesCrud.update(payload.id, payload)
      return
    }

    housesCrud.create(payload)
  }

  function assignResidentToHouse(payload) {
    const nextAssignment = {
      id: payload.id ?? Date.now(),
      houseId: Number(payload.houseId),
      residentId: Number(payload.residentId),
      startDate: payload.startDate,
      endDate: payload.endDate || '',
      isActive: !payload.endDate,
    }

    setDb((current) => {
      const activeForHouse = current.houseResidents.find(
        (item) => item.houseId === nextAssignment.houseId && item.isActive,
      )

      const previousAssignments = current.houseResidents.map((item) => {
        if (!activeForHouse || item.id !== activeForHouse.id) {
          return item
        }

        return {
          ...item,
          isActive: false,
          endDate:
            item.endDate ||
            new Date(new Date(nextAssignment.startDate).getTime() - 86400000)
              .toISOString()
              .slice(0, 10),
        }
      })

      return {
        ...current,
        houseResidents: [...previousAssignments, nextAssignment],
        houses: current.houses.map((house) =>
          house.id === nextAssignment.houseId
            ? { ...house, occupancyStatus: 'occupied' }
            : house,
        ),
      }
    })
  }

  function saveExpenseCategory(payload) {
    if (payload.id) {
      expenseCategoriesCrud.update(payload.id, payload)
      return
    }

    expenseCategoriesCrud.create(payload)
  }

  function saveExpense(payload) {
    const normalizedPayload = {
      ...payload,
      amount: Number(payload.amount),
      expenseCategoryId: Number(payload.expenseCategoryId),
    }

    if (payload.id) {
      expensesCrud.update(payload.id, normalizedPayload)
      return
    }

    expensesCrud.create(normalizedPayload)
  }

  function recordPayment(payload) {
    const allocations = payload.billDetailIds.map((billDetailId) => {
      const detail = billingRecords.billDetails.find((item) => item.id === Number(billDetailId))
      return {
        monthlyBillId: detail.monthlyBillId,
        monthlyBillDetailId: detail.id,
        amountPaid: detail.remainingAmount,
      }
    })

    const firstDetail = billingRecords.billDetails.find(
      (item) => item.id === Number(payload.billDetailIds[0]),
    )

    setDb((current) => ({
      ...current,
      payments: [
        ...current.payments,
        {
          id: Date.now(),
          residentId: firstDetail.residentId,
          houseId: firstDetail.houseId,
          paymentDate: payload.paymentDate,
          totalPaid: allocations.reduce((total, item) => total + item.amountPaid, 0),
          paymentMethod: payload.paymentMethod,
          notes: payload.notes,
          createdBy: 'system-ui',
          allocations,
        },
      ],
    }))
  }

  function handleSelectedYear(nextYear) {
    setSelectedYear(nextYear)
    setSelectedMonthKey(`${nextYear}-06`)
  }

  return {
    activeAssignments,
    activePage,
    billingRecords,
    dashboardMetrics,
    db,
    houseHistories,
    monthlyDetail,
    monthlyFinanceSeries,
    outstandingBillDetails,
    selectedMonthKey,
    selectedYear,
    setActivePage,
    setSelectedMonthKey,
    setSelectedYear: handleSelectedYear,
    shellSummary,
    saveExpense,
    saveExpenseCategory,
    saveHouse,
    saveResident,
    assignResidentToHouse,
    recordPayment,
  }
}
