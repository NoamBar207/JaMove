import { type FormEvent, useState } from "react";
import api, { apiErrorMessage } from "../lib/api.ts";

type ImportRow = {
  url: string;
  ok: boolean;
  jamoveoId?: string;
  title?: string;
  artist?: string;
  error?: string;
};

type ImportResponseBody = {
  imported: number;
  failed: number;
  results: ImportRow[];
};

function parseUrlsFromText(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(/[\s,;\n\r]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    ),
  ];
}

export default function Tab4uImportPage() {
  const [urlsText, setUrlsText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [response, setResponse] = useState<ImportResponseBody | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const urls = parseUrlsFromText(urlsText);
    if (!urls.length) {
      setErrorMsg("Paste at least one Tab4u song URL.");
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setResponse(null);

    try {
      const { data } = await api.post<ImportResponseBody>(
        "/api/admin/import/tab4u",
        { urls }
      );
      setResponse(data);
    } catch (err) {
      setErrorMsg(apiErrorMessage(err, "Import failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page tab4u-import-page">
      <h1>Import Tab4u</h1>
      <p className="muted lead">
        Fetches chord pages server-side (Tab4u cannot be called directly from the
        browser due to cross-origin blocking). Imports go into Mongo as{" "}
        <strong>tab4u:…</strong> songs — appear in Results search after completion.
      </p>

      <form className="form" onSubmit={handleSubmit}>
        <label>
          Tab4u URLs (comma, space, or line separated)
          <textarea
            name="urls"
            rows={6}
            value={urlsText}
            onChange={(e) => setUrlsText(e.target.value)}
            placeholder="https://www.tab4u.com/tabs/songs/5488_Led_Zeppelin_-_…"
          />
        </label>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? "Importing…" : "Import"}
        </button>
      </form>

      {errorMsg && <p className="form-error">{errorMsg}</p>}

      {response !== null && (
        <section className="tab4u-import-results" aria-live="polite">
          <p className="muted small">
            {response.imported} imported · {response.failed} failed ·{" "}
            {response.results.length} total
          </p>
          <ul className="tab4u-import-result-list">
            {response.results.map((r, i) => (
              <li key={`${r.url}-${i}`} data-ok={r.ok}>
                {r.ok ? (
                  <>
                    <strong>{r.jamoveoId}</strong> — {r.title} —{" "}
                    <span className="muted">{r.artist}</span>
                  </>
                ) : (
                  <>
                    <span className="muted">{r.url.slice(0, 80)}</span> —
                    <span className="form-error"> {r.error}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
