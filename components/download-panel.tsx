export function DownloadPanel({ logId }: { logId: string }) {
  return (
    <section className="panel">
      <h2>Download data</h2>
      <p>
        Save every photograph’s title, note, pin, and dates from this log. Images stay on the
        site; the file points at them with a media path.
      </p>
      <div className="row-actions" style={{ marginTop: "0.85rem" }}>
        <a className="btn btn-brass btn-small" href={`/log/${logId}/download`} download>
          Download JSON
        </a>
        <a
          className="btn btn-quiet btn-small"
          href={`/log/${logId}/download?format=csv`}
          download
        >
          Download CSV
        </a>
      </div>
    </section>
  );
}
