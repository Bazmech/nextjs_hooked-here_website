import type { ReactNode } from "react";

export function StatusPage({
  kicker,
  title,
  lede,
  actions,
  note,
  brand,
}: {
  kicker: string;
  title: string;
  lede: string;
  actions: ReactNode;
  note?: string;
  brand?: ReactNode;
}) {
  return (
    <div className="page">
      {brand ? <div className="status-brand">{brand}</div> : null}
      <section className="status-page">
        <p className="kicker">{kicker}</p>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        <div className="hero-actions">{actions}</div>
        {note ? <p className="status-note">{note}</p> : null}
      </section>
    </div>
  );
}
