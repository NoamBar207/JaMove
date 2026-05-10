export function LiveSongHeader({
  title,
  artist,
  isAdmin,
  onQuit,
}: {
  title: string;
  artist: string;
  isAdmin: boolean;
  onQuit: () => void;
}) {
  return (
    <header className="live-page-top">
      <div className="live-page-title-block">
        <h1 className="live-page-title">{title}</h1>
        <p className="live-page-artist">{artist}</p>
      </div>
      {isAdmin && (
        <button type="button" className="btn live-page-quit" onClick={onQuit}>
          Quit
        </button>
      )}
    </header>
  );
}
