export function LiveAutoScrollBar({
  autoScrollOn,
  isAdmin,
  onToggle,
}: {
  autoScrollOn: boolean;
  isAdmin: boolean;
  onToggle: () => void;
}) {
  return (
    <footer className="live-page-bar">
      <button
        type="button"
        className={`btn live-scroll-toggle ${autoScrollOn ? "live-scroll-toggle--on" : ""}`}
        disabled={!isAdmin}
        aria-pressed={autoScrollOn}
        title={
          isAdmin
            ? "Toggle auto-scroll for everyone"
            : "Auto-scroll is controlled by the admin"
        }
        onClick={onToggle}
      >
        {autoScrollOn ? "Auto-scroll on" : "Auto-scroll off"}
      </button>
    </footer>
  );
}
