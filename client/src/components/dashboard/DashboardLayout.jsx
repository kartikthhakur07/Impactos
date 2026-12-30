export default function DashboardLayout({
  sidebar,
  sidebarOpen,
  onCloseSidebar,
  onOpenSidebar,
  children,
}) {
  return (
    <div className="dash-shell">
      {sidebarOpen && <div className="d-backdrop" onClick={onCloseSidebar} />}

      {sidebar}

      <div className="d-workspace">
        <div className="d-mobile-bar">
          <button type="button" className="button-secondary" onClick={onOpenSidebar}>
            Menu
          </button>
          <span className="d-brand-name">ImpactOS</span>
        </div>

        <main className="d-main">{children}</main>
      </div>
    </div>
  );
}
