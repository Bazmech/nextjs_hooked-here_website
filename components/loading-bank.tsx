export function LoadingBank({ label = "Opening the log…" }: { label?: string }) {
  return (
    <div className="page" aria-busy="true" aria-live="polite">
      <p className="kicker">Hooked Here</p>
      <div className="stack">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
      <p className="muted">{label}</p>
    </div>
  );
}
