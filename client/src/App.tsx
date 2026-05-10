import type { ComponentType, ReactElement } from "react";
import { Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout.tsx";
import { AdminRoute } from "./components/route/AdminRoute.tsx";
import { GuestRoute } from "./components/route/GuestRoute.tsx";
import { ProtectedRoute } from "./components/route/ProtectedRoute.tsx";
import LivePage from "./pages/LivePage.tsx";
import LoginPage from "./pages/LoginPage.tsx";
import MainPage from "./pages/MainPage.tsx";
import ResultsPage from "./pages/ResultsPage.tsx";
import Tab4uImportPage from "./pages/Tab4uImportPage.tsx";
import SignupAdminPage from "./pages/SignupAdminPage.tsx";
import SignupPage from "./pages/SignupPage.tsx";
import { RehearsalSocketProvider } from "./contexts/RehearsalSocketContext.tsx";

/** Nested under authenticated `/` — `path: "/"` is the app home (RR `index`). */
type NestedAppRoute = {
  key: string;
  path: string;
  Page: ComponentType;
  adminOnly?: boolean;
};

const guestPaths: { path: string; Page: ComponentType }[] = [
  { path: "/login", Page: LoginPage },
  { path: "/signup", Page: SignupPage },
  { path: "/signup-admin", Page: SignupAdminPage },
];

const nestedAppRoutes: NestedAppRoute[] = [
  { key: "main", path: "/", Page: MainPage },
  { key: "results", path: "results", Page: ResultsPage, adminOnly: true },
  {
    key: "import-tab4u",
    path: "import/tab4u",
    Page: Tab4uImportPage,
    adminOnly: true,
  },
  { key: "live", path: "live", Page: LivePage },
];

function AuthenticatedShell() {
  return (
    <RehearsalSocketProvider>
      <AppLayout />
    </RehearsalSocketProvider>
  );
}

function nestedRouteEl(r: NestedAppRoute): ReactElement {
  const P = r.Page;
  const element = r.adminOnly ? (
    <AdminRoute>
      <P />
    </AdminRoute>
  ) : (
    <P />
  );
  if (r.path === "/") {
    return <Route key={r.key} index element={element} />;
  }
  return <Route key={r.key} path={r.path} element={element} />;
}

export default function App() {
  return (
    <Routes>
      {guestPaths.map(({ path, Page }) => (
        <Route
          key={path}
          path={path}
          element={
            <GuestRoute>
              <Page />
            </GuestRoute>
          }
        />
      ))}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AuthenticatedShell />
          </ProtectedRoute>
        }
      >
        {nestedAppRoutes.map(nestedRouteEl)}
      </Route>
    </Routes>
  );
}
