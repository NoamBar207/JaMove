import { useAuth } from "../contexts/AuthContext.tsx";
import { useRehearsalSocket } from "../contexts/RehearsalSocketContext.tsx";
import { useNavigate } from "react-router-dom";
import { MainPageFrame, MainPlayerStatus } from "./MainPageShell.tsx";
import { useMainPageAdminSearch } from "../hooks/useMainPageAdminSearch.ts";

export default function MainPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { rehearsalState, emitAdminSearch } = useRehearsalSocket();
  const { searchInput, setSearchInput, handleSearchSubmit } = useMainPageAdminSearch({
    user,
    rehearsalState,
    emitAdminSearch,
    navigate,
  });

  if (!rehearsalState) {
    return (
      <MainPageFrame>
        <p className="muted lead">Loading rehearsal state…</p>
      </MainPageFrame>
    );
  }

  const { view } = rehearsalState;

  if (user?.role === "admin" && (view === "main" || view === "results")) {
    return (
      <MainPageFrame>
        <p className="muted lead">
          {view === "main"
            ? "Start a rehearsal by searching the catalog."
            : "Try another search — results appear on the Results tab."}
        </p>
        <form className="form main-search-form" onSubmit={handleSearchSubmit}>
          <label>
            Search any song…
            <input
              name="query"
              type="search"
              autoComplete="off"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Artist or title"
            />
          </label>
          <button type="submit" className="btn primary">
            Search
          </button>
        </form>
      </MainPageFrame>
    );
  }

  if (user?.role !== "admin" && (view === "main" || view === "results")) {
    return <MainPlayerStatus view={view} />;
  }

  return (
    <MainPageFrame>
      <p className="muted lead">Updating…</p>
    </MainPageFrame>
  );
}
