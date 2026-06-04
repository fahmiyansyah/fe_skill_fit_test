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

const pageComponents = {
  dashboard: DashboardPage,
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
    <AppShell
      navigationItems={navigationItems}
      activePage={appState.activePage}
      onNavigate={appState.setActivePage}
      summary={appState.shellSummary}
    >
      <ActivePage {...appState} />
    </AppShell>
  )
}

export default App
