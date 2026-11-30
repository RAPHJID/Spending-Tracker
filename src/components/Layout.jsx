import {
  NavLink,
  Link,
  Outlet,
} from "react-router-dom";

import {
  House,
  CalendarDays,
  Wallet,
  List,
  Banknote,
  Settings,
  Plus,
} from "lucide-react";

import BottomNav from "./BottomNav";

const navigation = [
  {
    label: "Overview",
    path: "/",
    icon: House,
  },
  {
    label: "Calendar",
    path: "/calendar",
    icon: CalendarDays,
  },
  {
    label: "Envelopes",
    path: "/envelopes",
    icon: Wallet,
  },
  {
    label: "Transactions",
    path: "/transactions",
    icon: List,
  },
  {
    label: "Payday",
    path: "/payday",
    icon: Banknote,
  },
  {
    label: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

function Layout() {
  return (
    <div className="app-layout">
      {/* Desktop sidebar */}

      <aside className="sidebar">
        <div>
          <Link to="/" className="brand">
            margin<span className="brand-dot">.</span>
          </Link>

          <p className="brand-caption">
            Every cent counts
          </p>
        </div>

        <p className="sidebar-label">
          Workspace
        </p>

        <nav
          className="sidebar-nav"
          aria-label="Desktop navigation"
        >
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className="sidebar-link"
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/record"
            className="btn btn-primary btn-block"
          >
            <Plus size={19} />
            Record expense
          </Link>

          <p className="sidebar-note">
            It's not just what you earn.
            <br />
            It's what you keep.
          </p>
        </div>
      </aside>

      {/* Mobile header */}

      <header className="mobile-header">
        <Link to="/" className="brand">
          margin<span className="brand-dot">.</span>
        </Link>

        <Link
          to="/settings"
          className="icon-button"
          aria-label="Settings"
        >
          <Settings size={20} />
        </Link>
      </header>

      {/* Main page content */}

      <main className="main-content">
        <div className="page-container">
          <Outlet />
        </div>
      </main>

      <BottomNav />
    </div>
  );
}

export default Layout;