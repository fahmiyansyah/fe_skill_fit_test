import './App.css'
import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useCommunityAdminData } from './app/useCommunityAdminData'
import { AppShell } from './components/layout/AppShell'
import { NotificationCenter } from './components/ui/NotificationCenter'
import { navigationItems } from './config/navigation'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { ExpensesPage } from './features/expenses/ExpensesPage'
import { HousesPage } from './features/houses/HousesPage'
import { BillsPage } from './features/bills/BillsPage'
import { PaymentsPage } from './features/payments/PaymentsPage'
import { ReportsPage } from './features/reports/ReportsPage'
import { ResidentsPage } from './features/residents/ResidentsPage'
import { UsersPage } from './features/users/UsersPage'
import { FeeTypesPage } from './features/fee-types/FeeTypesPage'
import { ExpenseCategoriesPage } from './features/expense-categories/ExpenseCategoriesPage'
import { LoginPage } from './features/auth/LoginPage'
import { EmptyState } from './components/ui/EmptyState'

const pageComponents = {
  dashboard: DashboardPage,
  users: UsersPage,
  feeTypes: FeeTypesPage,
  expenseCategories: ExpenseCategoriesPage,
  residents: ResidentsPage,
  houses: HousesPage,
  bills: BillsPage,
  payments: PaymentsPage,
  expenses: ExpensesPage,
  reports: ReportsPage,
}

const pagePathMap = {
  dashboard: '/dashboard',
  users: '/users',
  feeTypes: '/fee-types',
  expenseCategories: '/expense-categories',
  residents: '/residents',
  houses: '/houses',
  bills: '/bills',
  payments: '/payments',
  expenses: '/expenses',
  reports: '/reports',
}

const pathPageMap = Object.entries(pagePathMap).reduce((accumulator, [pageId, path]) => {
  accumulator[path] = pageId
  return accumulator
}, {})

function App() {
  const location = useLocation()
  const routePage = pathPageMap[location.pathname] ?? null
  const appState = useCommunityAdminData(routePage ?? 'dashboard')
  const {
    activePage: stateActivePage,
    authError,
    currentUser,
    error,
    handleLogin,
    handleLogout,
    isAuthenticated,
    isLoading,
    paymentDraft,
    setActivePage,
    shellSummary,
  } = appState
  const navigate = useNavigate()
  const activePage = routePage ?? stateActivePage
  const ActivePage = pageComponents[activePage]
  const pageKey =
    activePage === 'payments' && paymentDraft
      ? `payments-${paymentDraft.residentId}-${paymentDraft.billIds.join('-')}-${paymentDraft.annualPayment ? 'annual' : 'normal'}`
      : activePage
  const isRouteSyncing = useRef(false)

  const handleNavigate = useCallback((nextPage) => {
    const targetPath = pagePathMap[nextPage] ?? pagePathMap.dashboard

    if (location.pathname !== targetPath) {
      navigate(targetPath)
    }
  }, [location.pathname, navigate])

  useEffect(() => {
    if (!isAuthenticated) {
      if (location.pathname !== '/login') {
        navigate('/login', { replace: true })
      }
      return
    }

    if (location.pathname === '/' || location.pathname === '/login') {
      navigate(pagePathMap[stateActivePage] ?? pagePathMap.dashboard, { replace: true })
      return
    }

    if (routePage && routePage !== stateActivePage) {
      isRouteSyncing.current = true
      setActivePage(routePage)
    }
  }, [isAuthenticated, location.pathname, navigate, routePage, setActivePage, stateActivePage])

  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    const targetPath = pagePathMap[stateActivePage] ?? pagePathMap.dashboard

    if (
      location.pathname !== targetPath &&
      location.pathname !== '/login' &&
      !isRouteSyncing.current
    ) {
      navigate(targetPath)
    }

    isRouteSyncing.current = false
  }, [isAuthenticated, location.pathname, navigate, stateActivePage])

  return (
    <>
      <NotificationCenter />
      {isAuthenticated ? (
        <AppShell
          navigationItems={navigationItems}
          activePage={activePage}
          currentUser={currentUser}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
          summary={shellSummary}
        >
          {error ? (
            <div className="page">
              <section className="section-card">
                <EmptyState title="API belum tersambung" description={error} />
              </section>
            </div>
          ) : isLoading ? (
            <div className="page">
              <section className="section-card">
                <EmptyState title="Memuat data" description="Frontend sedang mengambil data real dari backend." />
              </section>
            </div>
          ) : (
            <ActivePage key={pageKey} {...appState} />
          )}
        </AppShell>
      ) : (
        <LoginPage
          error={authError}
          isLoading={isLoading}
          onLogin={handleLogin}
        />
      )}
    </>
  )
}

export default App
