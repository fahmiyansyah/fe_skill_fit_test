export function AppShell({
  activePage,
  children,
  navigationItems,
  onNavigate,
  summary,
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar__brand">
          <span className="sidebar__eyebrow">RT Management Suite</span>
          <h1 className="sidebar__title">Komplek Elite Dashboard</h1>
          <p className="sidebar__subtitle">
            Setup FE modular untuk administrasi warga, iuran, dan pengeluaran.
          </p>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sidebar__nav-button ${activePage === item.id ? 'is-active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <span className="sidebar__nav-label">{item.label}</span>
              <span className="sidebar__nav-note">{item.description}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar__summary">
          <div className="sidebar__summary-card">
            Rumah aktif
            <strong>{summary.occupiedHouses} unit</strong>
          </div>
          <div className="sidebar__summary-card">
            Warga terdaftar
            <strong>{summary.totalResidents} orang</strong>
          </div>
          <div className="sidebar__summary-card">
            Saldo berjalan {summary.activeYear}
            <strong>{summary.cashBalance}</strong>
          </div>
        </div>
      </aside>

      <main className="app-main">{children}</main>
    </div>
  )
}
