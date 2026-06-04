import './App.css'
import { useCommunityAdminData } from './app/useCommunityAdminData'
import { AppShell } from './components/layout/AppShell'
import { navigationItems } from './config/navigation'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { ExpensesPage } from './features/expenses/ExpensesPage'
import { HousesPage } from './features/houses/HousesPage'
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
  payments: PaymentsPage,
  expenses: ExpensesPage,
  reports: ReportsPage,
}

function App() {
  const appState = useCommunityAdminData()
  const ActivePage = pageComponents[appState.activePage]

  return (
    appState.isAuthenticated ? (
      <AppShell
        navigationItems={navigationItems}
        activePage={appState.activePage}
        currentUser={appState.currentUser}
        onNavigate={appState.setActivePage}
        onLogout={appState.handleLogout}
        summary={appState.shellSummary}
      >
        {appState.error ? (
          <div className="page">
            <section className="section-card">
              <EmptyState title="API belum tersambung" description={appState.error} />
            </section>
          </div>
        ) : appState.isLoading ? (
          <div className="page">
            <section className="section-card">
              <EmptyState title="Memuat data" description="Frontend sedang mengambil data real dari backend." />
            </section>
          </div>
        ) : (
          <ActivePage {...appState} />
        )}
      </AppShell>
    ) : (
      <LoginPage
        error={appState.authError}
        isLoading={appState.isLoading}
        onLogin={appState.handleLogin}
      />
    )
  )
}

export default App
