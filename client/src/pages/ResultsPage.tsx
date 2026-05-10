import { type FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ResultsSearchFeedback } from "../components/results/ResultsSearchFeedback.tsx";
import { ResultsSongGrid } from "../components/results/ResultsSongGrid.tsx";
import { ResultsStatusScreen } from "../components/results/ResultsStatusScreen.tsx";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useRehearsalSocket } from "../contexts/RehearsalSocketContext.tsx";
import { useResultsSearch } from "../hooks/useResultsSearch.ts";

export default function ResultsPage() {
  const { user } = useAuth();
  const { rehearsalState, emitAdminSelectSong, emitAdminSearch } =
    useRehearsalSocket();
  const [searchParams] = useSearchParams();

  const query =
    rehearsalState?.query?.trim() ||
    (searchParams.get("q")?.trim() ?? "");

  const readySearch =
    rehearsalState != null && rehearsalState.view === "results";

  const { songs, loadError, loading } = useResultsSearch({
    query,
    ready: readySearch,
  });

  const [searchDraft, setSearchDraft] = useState(query);
  useEffect(() => {
    setSearchDraft(query);
  }, [query]);

  if (!rehearsalState) {
    return <ResultsStatusScreen message="Loading…" />;
  }

  if (rehearsalState.view !== "results") {
    const msg =
      rehearsalState.view === "main"
        ? "Search from Main first — songs appear here after your query is sent to the session."
        : rehearsalState.view === "live"
          ? "The session is on Live — open the Live tab."
          : "Syncing with the session…";
    return <ResultsStatusScreen message={msg} />;
  }

  function handleResultsSearchSubmit(e: FormEvent) {
    e.preventDefault();
    if (user?.role !== "admin") return;
    emitAdminSearch(searchDraft.trim());
  }

  return (
    <div className="page results-page">
      <h1>Results</h1>
      <p className="muted small results-query" aria-live="polite">
        {query ? (
          <>
            Search: <strong className="results-query-strong">{query}</strong>
          </>
        ) : (
          <>
            Showing the full catalog plus any imported songs below. Narrow results from{" "}
            <strong className="results-query-strong">Main</strong> with a keyword search.
          </>
        )}
      </p>

      {user?.role === "admin" && (
        <form
          className="form main-search-form results-page-search"
          onSubmit={handleResultsSearchSubmit}
        >
          <label>
            Search again…
            <input
              name="query"
              type="search"
              autoComplete="off"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Artist or title (empty = full catalog)"
            />
          </label>
          <button type="submit" className="btn primary">
            Search
          </button>
        </form>
      )}

      <ResultsSearchFeedback
        loadError={loadError}
        loading={loading}
        songs={songs}
        query={query}
      />
      {songs && songs.length > 0 && (
        <ResultsSongGrid songs={songs} onSelectSong={emitAdminSelectSong} />
      )}
    </div>
  );
}
