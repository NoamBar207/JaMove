import { useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useRehearsalSocket } from "../contexts/RehearsalSocketContext.tsx";

const mainNavLinks = [
  { key: "main", to: "/", label: "Main", end: true },
  { key: "results", to: "/results", label: "Results", adminOnly: true },
  {
    key: "import-tab4u",
    to: "/import/tab4u",
    label: "Tab4u import",
    adminOnly: true,
  },
  { key: "live", to: "/live", label: "Live" },
];

function navLinkActiveClass(isActive: boolean): string {
  return `app-nav-link ${isActive ? "active" : ""}`.trim();
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { socketConnected, rehearsalState } = useRehearsalSocket();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!rehearsalState) return;
    const { view, songId } = rehearsalState;

    if (view === "live" && songId) {
      if (location.pathname !== "/live") {
        navigate("/live", { replace: true });
      }
      return;
    }

    if (
      view === "main" &&
      (location.pathname === "/live" || location.pathname === "/results")
    ) {
      navigate("/", { replace: true });
    }
  }, [rehearsalState, location.pathname, navigate]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const visibleNav = mainNavLinks.filter((item) => {
    if (!("adminOnly" in item) || item.adminOnly !== true) return true;
    return user?.role === "admin";
  });

  return (
    <div className="app-shell">
      <header className="app-top">
        <span className="app-brand">JaMoveo</span>
        <nav className="app-nav" aria-label="Main">
          {visibleNav.map((item) => (
            <NavLink
              key={item.key}
              to={item.to}
              className={({ isActive }) => navLinkActiveClass(isActive)}
              {...("end" in item ? { end: item.end } : {})}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="app-top-meta">
          <span
            className={`socket-dot ${socketConnected ? "on" : "off"}`}
            title={
              socketConnected
                ? "Connected"
                : "Not connected — check your network or refresh the page"
            }
            aria-label={
              socketConnected
                ? "Live rehearsal updates on"
                : "Live rehearsal updates off"
            }
          />
          <span className="role-pill" data-role={user?.role}>
            {user?.role ?? "…"}
          </span>
          <span className="user-name muted">{user?.username}</span>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
