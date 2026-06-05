import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  computeDashboardMetrics,
  computeOutstandingBillDetails,
  getActiveHouseAssignments,
  getHouseResidentHistory,
} from '../lib/billing'
import {
  apiRequest,
  fetchAllPages,
  fetchCurrentUser,
  hasStoredToken,
  login,
  logout,
  uploadFile,
} from '../lib/api/client'
import { buildDb, normalizeMonthlyBill, normalizeMonthlyDetail } from '../lib/api/communityTransforms'
import { buildMonthKey, formatCurrency, parseMonthKey } from '../lib/formatters'
import { success, error } from '../lib/notifications'

function buildMonthlyFinanceSeries(reportSummary) {
  return (reportSummary?.summary ?? []).map((item) => ({
    monthKey: buildMonthKey(reportSummary.year, item.month),
    income: Number(item.income ?? 0),
    expense: Number(item.expense ?? 0),
    balance: Number(item.running_balance ?? 0),
    billed: 0,
  }))
}

function normalizeMonthlyBills(rows) {
  const monthlyBills = rows.map(normalizeMonthlyBill)
  const billDetails = monthlyBills.flatMap((bill) => bill.details)

  return { monthlyBills, billDetails }
}

function createEmptyMonthlyDetail(monthKey) {
  return {
    incomeEntries: [],
    expenseEntries: [],
    bills: [],
    totalIncome: 0,
    totalExpense: 0,
    monthKey,
  }
}

function pageNeedsCoreData(page) {
  return ['dashboard', 'residents', 'houses', 'reports'].includes(page)
}

function pageNeedsBillingData(page) {
  return ['dashboard', 'houses', 'bills', 'payments', 'reports'].includes(page)
}

export function useCommunityAdminData(initialActivePage = 'dashboard') {
  const [db, setDb] = useState({
    residents: [],
    houses: [],
    houseResidents: [],
  })
  const [activePage, setActivePage] = useState(initialActivePage)
  const [selectedYear, setSelectedYear] = useState(2026)
  const [selectedMonthKey, setSelectedMonthKey] = useState('')
  const [paymentDraft, setPaymentDraft] = useState(null)
  const [billingRecords, setBillingRecords] = useState({ monthlyBills: [], billDetails: [] })
  const [monthlyFinanceSeries, setMonthlyFinanceSeries] = useState([])
  const [monthlyDetail, setMonthlyDetail] = useState(createEmptyMonthlyDetail('2026-06'))
  const [isLoading, setIsLoading] = useState(true)
  const [dataVersion, setDataVersion] = useState(0)
  const [error, setError] = useState('')
  const [authError, setAuthError] = useState('')
  const [currentUser, setCurrentUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(hasStoredToken())
  const hasLoadedInitialData = useRef(false)
  const hasSkippedInitialPeriodReload = useRef(false)
  const hasLoadedCoreData = useRef(false)
  const hasLoadedBillingData = useRef(false)
  const initialPeriodRef = useRef({ year: 2026, monthKey: '2026-06' })
  const initialPageRef = useRef(initialActivePage)

  const reloadCoreData = useCallback(async () => {
    const [residents, houses, houseResidents] = await Promise.all([
      fetchAllPages('/residents'),
      fetchAllPages('/houses'),
      fetchAllPages('/house-residents?with=house,resident'),
    ])

    setDb(
      buildDb({
        residents,
        houses,
        houseResidents,
      }),
    )
    hasLoadedCoreData.current = true
    setDataVersion((current) => current + 1)
  }, [])

  const reloadBillingData = useCallback(async (year, monthKey) => {
    const [monthlyBillsRows, reportSummaryPayload] = await Promise.all([
      fetchAllPages(`/monthly-bills?bill_year=${year}&with=house,resident,details.feeType&sort_by=bill_month&sort_direction=asc`),
      apiRequest(`/custom/reports/summary?year=${year}`),
    ])

    const nextBillingRecords = normalizeMonthlyBills(monthlyBillsRows)
    
    // If month is selected, also fetch that month's detail
    if (monthKey) {
      const { month } = parseMonthKey(monthKey)
      const monthlyDetailPayload = await apiRequest(`/custom/reports/monthly-detail?month=${month}&year=${year}`)
      const normalizedMonthlyDetail = normalizeMonthlyDetail(monthlyDetailPayload.data)
      normalizedMonthlyDetail.bills = nextBillingRecords.monthlyBills.filter(
        (bill) => bill.billMonth === month && bill.billYear === year,
      )
      setMonthlyDetail(normalizedMonthlyDetail)
    }

    setBillingRecords(nextBillingRecords)
    setMonthlyFinanceSeries(buildMonthlyFinanceSeries(reportSummaryPayload.data))
    hasLoadedBillingData.current = true
    setDataVersion((current) => current + 1)
  }, [])

  const ensurePageData = useCallback(async (page, year, monthKey) => {
    const tasks = []

    if (pageNeedsCoreData(page) && !hasLoadedCoreData.current) {
      tasks.push(reloadCoreData())
    }

    if (pageNeedsBillingData(page) && !hasLoadedBillingData.current) {
      tasks.push(reloadBillingData(year, monthKey))
    }

    if (tasks.length === 0) {
      return
    }

    setIsLoading(true)
    setError('')

    try {
      await Promise.all(tasks)
    } finally {
      setIsLoading(false)
    }
  }, [reloadBillingData, reloadCoreData])

  const generateAllBills = useCallback(async () => {
    await apiRequest('/custom/monthly-bills/generate', {
      method: 'POST',
      body: JSON.stringify({}),
    })

    await reloadBillingData(selectedYear, selectedMonthKey)
  }, [reloadBillingData, selectedMonthKey, selectedYear])

  useEffect(() => {
    let isMounted = true

    async function loadInitialData() {
      if (!hasStoredToken()) {
        setIsLoading(false)
        setIsAuthenticated(false)
        return
      }

      setIsLoading(true)
      setError('')
      setAuthError('')

      try {
        const user = await fetchCurrentUser()

        if (!isMounted) {
          return
        }

        setCurrentUser(user)
        setIsAuthenticated(true)
        hasLoadedInitialData.current = true
        hasSkippedInitialPeriodReload.current = false
        await ensurePageData(initialPageRef.current, initialPeriodRef.current.year, initialPeriodRef.current.monthKey)
      } catch (loadError) {
        if (!isMounted) {
          return
        }

        setCurrentUser(null)
        setIsAuthenticated(false)
        setAuthError(loadError.message ?? 'Gagal login ke API.')
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadInitialData()

    return () => {
      isMounted = false
    }
  }, [ensurePageData])

  useEffect(() => {
    if (!hasLoadedInitialData.current || !isAuthenticated) {
      return
    }

    void ensurePageData(activePage, selectedYear, selectedMonthKey)
  }, [activePage, ensurePageData, isAuthenticated, selectedMonthKey, selectedYear])

  useEffect(() => {
    if (!hasLoadedInitialData.current) {
      return
    }

    if (!pageNeedsBillingData(activePage) || !hasLoadedBillingData.current) {
      return
    }

    if (!hasSkippedInitialPeriodReload.current) {
      hasSkippedInitialPeriodReload.current = true
      return
    }

    let isMounted = true

    async function loadPeriodData() {
      setIsLoading(true)
      setError('')

      try {
        await reloadBillingData(selectedYear, selectedMonthKey)
      } catch (loadError) {
        if (!isMounted) {
          return
        }

        setError(loadError.message ?? 'Gagal memuat data periode.')
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadPeriodData()

    return () => {
      isMounted = false
    }
  }, [activePage, reloadBillingData, selectedMonthKey, selectedYear])

  const activeAssignments = useMemo(() => getActiveHouseAssignments(db), [db])
  const houseHistories = useMemo(() => getHouseResidentHistory(db), [db])
  const outstandingBillDetails = useMemo(
    () => computeOutstandingBillDetails(billingRecords),
    [billingRecords],
  )
  const dashboardMetrics = useMemo(
    () =>
      computeDashboardMetrics({
        houses: db.houses,
        residents: db.residents,
        activeAssignments,
        monthlyFinanceSeries,
        outstandingBillDetails,
        paymentEntries: monthlyDetail.incomeEntries,
      }),
    [db.houses, db.residents, activeAssignments, monthlyDetail.incomeEntries, monthlyFinanceSeries, outstandingBillDetails],
  )

  const shellSummary = {
    occupiedHouses: dashboardMetrics.occupiedHouses,
    totalResidents: db.residents.length,
    activeYear: selectedYear,
    cashBalance: formatCurrency(dashboardMetrics.runningBalance),
  }

  async function saveUser(payload) {
    const body = {
      name: payload.name,
      email: payload.email,
      role: payload.role,
      ...(payload.password ? { password: payload.password } : {}),
    }

    if (payload.id) {
      await apiRequest(`/users/${payload.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      })
    } else {
      await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify({
          ...body,
          password: payload.password,
        }),
      })
    }

    setDataVersion((current) => current + 1)
  }

  async function saveResident(payload) {
    const ktpFilename = payload.ktpPhoto instanceof File
      ? await uploadFile(payload.ktpPhoto)
      : payload.ktpPhoto || null

    const body = {
      full_name: payload.fullName,
      phone_number: payload.phoneNumber,
      resident_status: payload.residentStatus,
      ktp_photo: ktpFilename,
      is_married: Boolean(payload.isMarried),
    }

    if (payload.id) {
      await apiRequest(`/residents/${payload.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      })
    } else {
      await apiRequest('/residents', {
        method: 'POST',
        body: JSON.stringify(body),
      })
    }

    await reloadCoreData()
  }

  async function saveHouse(payload) {
    const body = {
      house_number: payload.houseNumber,
      address: payload.address || null,
      occupancy_status: payload.occupancyStatus,
    }

    if (payload.id) {
      await apiRequest(`/houses/${payload.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      })
    } else {
      await apiRequest('/houses', {
        method: 'POST',
        body: JSON.stringify(body),
      })
    }

    await reloadCoreData()
  }

  async function assignResidentToHouse(payload) {
    await apiRequest(`/custom/houses/assign-resident/${payload.houseId}`, {
      method: 'POST',
      body: JSON.stringify({
        resident_id: Number(payload.residentId),
        start_date: payload.startDate || null,
        is_head_of_family: Boolean(payload.isHeadOfFamily),
      }),
    })

    setDataVersion((current) => current + 1)
    await reloadBillingData(selectedYear, selectedMonthKey)
  }

  async function deactivateHouseResident(payload) {
    await apiRequest(`/custom/house-residents/deactivate/${payload.assignmentId}`, {
      method: 'POST',
      body: JSON.stringify({
        end_date: payload.endDate || null,
      }),
    })

    await reloadCoreData()
    await reloadBillingData(selectedYear, selectedMonthKey)
  }

  async function setHeadOfFamily(payload) {
    await apiRequest(`/custom/house-residents/set-head/${payload.assignmentId}`, {
      method: 'POST',
      body: JSON.stringify({}),
    })

    await reloadCoreData()
    await reloadBillingData(selectedYear, selectedMonthKey)
  }

  async function vacateHouse(payload) {
    await apiRequest(`/custom/houses/vacate/${payload.houseId}`, {
      method: 'POST',
      body: JSON.stringify({
        end_date: payload.endDate || null,
      }),
    })

    await reloadCoreData()
    await reloadBillingData(selectedYear, selectedMonthKey)
  }

  async function saveFeeType(payload) {
    const body = {
      name: payload.name,
      amount: Number(payload.amount),
      description: payload.description || null,
      is_active: Boolean(payload.isActive),
    }

    if (payload.id) {
      await apiRequest(`/fee-types/${payload.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      })
    } else {
      await apiRequest('/fee-types', {
        method: 'POST',
        body: JSON.stringify(body),
      })
    }

    await reloadCoreData()
    await reloadBillingData(selectedYear, selectedMonthKey)
  }

  async function saveExpenseCategory(payload) {
    const body = {
      name: payload.name,
      description: payload.description || null,
      is_active: payload.isActive ?? true,
    }

    if (payload.id) {
      await apiRequest(`/expense-categories/${payload.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      })
    } else {
      await apiRequest('/expense-categories', {
        method: 'POST',
        body: JSON.stringify(body),
      })
    }

    setDataVersion((current) => current + 1)
  }

  async function saveExpense(payload) {
    const attachmentFilename = payload.attachment instanceof File
      ? await uploadFile(payload.attachment)
      : payload.attachment || null

    const body = {
      expense_category_id: Number(payload.expenseCategoryId),
      expense_date: payload.expenseDate,
      amount: Number(payload.amount),
      description: payload.description || null,
      attachment: attachmentFilename,
    }

    if (payload.id) {
      await apiRequest(`/expenses/${payload.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      })
    } else {
      await apiRequest('/expenses', {
        method: 'POST',
        body: JSON.stringify(body),
      })
    }

    setDataVersion((current) => current + 1)
    await reloadBillingData(selectedYear, selectedMonthKey)
  }

  async function recordPayment(payload) {
    const body = {
      payment_date: payload.paymentDate,
      payment_method: payload.paymentMethod,
      notes: payload.notes || null,
      annual_payment: Boolean(payload.annualPayment),
      ...(payload.residentId ? { resident_id: Number(payload.residentId) } : {}),
      ...(payload.houseId ? { house_id: Number(payload.houseId) } : {}),
      ...(payload.billIds?.length ? { monthly_bill_ids: payload.billIds.map(Number) } : {}),
    }

    await apiRequest('/custom/payments/record', {
      method: 'POST',
      body: JSON.stringify(body),
    })

    setDataVersion((current) => current + 1)
    await reloadBillingData(selectedYear, selectedMonthKey)
    setPaymentDraft(null)
  }

  function openPaymentForBill(bill) {
    setPaymentDraft({
      residentId: String(bill.residentId),
      billIds: [String(bill.id)],
      annualPayment: false,
    })
    setActivePage('payments')
  }

  async function handleLogin(credentials) {
    setIsLoading(true)
    setAuthError('')
    setError('')

    try {
      const user = await login(credentials)
      setCurrentUser(user)
      setIsAuthenticated(true)
      hasLoadedInitialData.current = true
      hasSkippedInitialPeriodReload.current = false
      hasLoadedCoreData.current = false
      hasLoadedBillingData.current = false
      await ensurePageData(activePage, initialPeriodRef.current.year, initialPeriodRef.current.monthKey)
    } catch (loginError) {
      setCurrentUser(null)
      setIsAuthenticated(false)
      setAuthError(loginError.message ?? 'Login gagal.')
      throw loginError
    } finally {
      setIsLoading(false)
    }
  }

  async function handleLogout() {
    setIsLoading(true)

    try {
      await logout()
    } finally {
      hasLoadedInitialData.current = false
      hasSkippedInitialPeriodReload.current = false
      hasLoadedCoreData.current = false
      hasLoadedBillingData.current = false
      setCurrentUser(null)
      setIsAuthenticated(false)
      setError('')
      setAuthError('')
      setBillingRecords({ monthlyBills: [], billDetails: [] })
      setMonthlyFinanceSeries([])
      setMonthlyDetail(createEmptyMonthlyDetail(initialPeriodRef.current.monthKey))
      setDb({
        residents: [],
        houses: [],
        houseResidents: [],
      })
      setIsLoading(false)
    }
  }

  function handleSelectedYear(nextYear) {
    setSelectedYear(nextYear)
    setSelectedMonthKey('')
  }

  return {
    activeAssignments,
    activePage,
    authError,
    billingRecords,
    currentUser,
    dashboardMetrics,
    dataVersion,
    deactivateHouseResident,
    db,
    generateAllBills,
    handleLogin,
    handleLogout,
    houseHistories,
    isAuthenticated,
    monthlyDetail,
    monthlyFinanceSeries,
    outstandingBillDetails,
    openPaymentForBill,
    paymentDraft,
    selectedMonthKey,
    selectedYear,
    setActivePage,
    setSelectedMonthKey,
    setSelectedYear: handleSelectedYear,
    shellSummary,
    saveFeeType,
    saveExpense,
    saveExpenseCategory,
    saveHouse,
    saveResident,
    saveUser,
    assignResidentToHouse,
    error,
    setHeadOfFamily,
    isLoading,
    recordPayment,
    vacateHouse,
  }
}
