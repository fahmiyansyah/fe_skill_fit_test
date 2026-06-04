import { useMemo, useState } from 'react'

export function AppShell({
  activePage,
  children,
  currentUser,
  navigationItems,
  onNavigate,
  onLogout,
  summary,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const activeItem = useMemo(
    () => navigationItems.find((item) => item.id === activePage),
    [activePage, navigationItems],
  )

  function getNavIcon(label) {
    return label.slice(0, 1).toUpperCase()
  }

  return (
    <div className={`app-shell ${isSidebarOpen ? '' : 'is-sidebar-collapsed'}`}>
      <aside className={`sidebar ${isSidebarOpen ? '' : 'is-collapsed'}`}>
        <div className="sidebar__brand">
          <button
            type="button"
            className="sidebar__toggle"
            onClick={() => setIsSidebarOpen((current) => !current)}
            aria-label={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          {isSidebarOpen ? (
            <>
              <span className="sidebar__eyebrow">RT Admin</span>
              <h1 className="sidebar__title">Komplek Elite</h1>
            </>
          ) : (
            <span className="sidebar__eyebrow">RT</span>
          )}
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sidebar__nav-button ${activePage === item.id ? 'is-active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <span className="sidebar__nav-icon">{getNavIcon(item.label)}</span>
              <span className="sidebar__nav-label">{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="app-main">
        <header className="topbar">
          <div>
            <div className="topbar__eyebrow">Administrasi RT</div>
            <h2 className="topbar__title">{activeItem?.label}</h2>
          </div>
          <div className="topbar__meta">
            {currentUser ? <span className="chip">{currentUser.name}</span> : null}
            <span className="chip">Rumah aktif {summary.occupiedHouses}</span>
            <span className="chip">{summary.cashBalance}</span>
            <button type="button" className="button button--subtle" onClick={onLogout}>
              Logout
            </button>
          </div>
        </header>

        {children}
      </main>
    </div>
  )
}
