import Link from "next/link";

export function Pagination({
  page,
  totalPages,
  path,
}: {
  page: number;
  totalPages: number;
  path: string;
}) {
  if (totalPages <= 1) return null;
  const href = (number: number) => (number <= 1 ? path : `${path}?page=${number}`);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (number) => number === 1 || number === totalPages || Math.abs(number - page) <= 1,
  );

  return (
    <nav className="pager" aria-label="Pagination">
      {page > 1 ? <Link href={href(page - 1)}>Previous</Link> : <span>Previous</span>}
      {pages.map((number, index) => {
        const previous = pages[index - 1];
        const gap = previous && number - previous > 1;
        return (
          <span key={number} style={{ display: "contents" }}>
            {gap ? <span>…</span> : null}
            {number === page ? (
              <span className="is-current" aria-current="page">
                {number}
              </span>
            ) : (
              <Link href={href(number)}>{number}</Link>
            )}
          </span>
        );
      })}
      {page < totalPages ? <Link href={href(page + 1)}>Next</Link> : <span>Next</span>}
    </nav>
  );
}
