import type { ReactNode } from "react";

/** Full-page Results layout with only a title + status line (loading / syncing). */
export function ResultsStatusScreen({
  message,
  children,
}: {
  message: string;
  children?: ReactNode;
}) {
  return (
    <div className="page">
      <h1>Results</h1>
      <p className="muted lead">{message}</p>
      {children}
    </div>
  );
}
