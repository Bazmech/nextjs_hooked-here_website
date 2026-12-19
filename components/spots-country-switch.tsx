"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RegionMap } from "@/components/region-map";
import { SpotsGlobePanel } from "@/components/spots-globe-panel";
import type { GlobeCountry } from "@/components/spots-globe";

const PAGE_SIZE = 10;

export type CountryCard = GlobeCountry & {
  code: string;
  summary: string;
};

type CountryTab = "list" | "globe";

export function SpotsCountrySwitch({ countries }: { countries: readonly CountryCard[] }) {
  const [tab, setTab] = useState<CountryTab>("list");
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(countries.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = useMemo(
    () => countries.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE),
    [countries, currentPage],
  );

  return (
    <div className="spots-country-switch">
      <div className="spots-country-tabs" role="tablist" aria-label="Countries with fishing spots">
        <button
          type="button"
          role="tab"
          id="spots-tab-list"
          aria-selected={tab === "list"}
          aria-controls="spots-panel-list"
          className={tab === "list" ? "spots-country-tab is-active" : "spots-country-tab"}
          onClick={() => setTab("list")}
        >
          List
        </button>
        <button
          type="button"
          role="tab"
          id="spots-tab-globe"
          aria-selected={tab === "globe"}
          aria-controls="spots-panel-globe"
          className={tab === "globe" ? "spots-country-tab is-active" : "spots-country-tab"}
          onClick={() => setTab("globe")}
        >
          Globe
        </button>
      </div>
      {tab === "list" ? (
        <div id="spots-panel-list" role="tabpanel" aria-labelledby="spots-tab-list">
          <ul className="region-grid">
            {visible.map((country) => (
              <li key={country.code}>
                <Link className="region-card" href={country.href}>
                  <RegionMap code={country.code} />
                  <span className="region-card-copy">
                    <span className="kicker">{country.code}</span>
                    <strong>{country.name}</strong>
                    <span>{country.summary}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {pageCount > 1 ? (
            <div className="spots-country-pager">
              <button
                type="button"
                className="btn btn-quiet btn-small"
                disabled={currentPage === 0}
                onClick={() => setPage((current) => Math.max(0, current - 1))}
              >
                Previous
              </button>
              <p>
                {currentPage + 1} of {pageCount}
              </p>
              <button
                type="button"
                className="btn btn-quiet btn-small"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div id="spots-panel-globe" role="tabpanel" aria-labelledby="spots-tab-globe">
          <SpotsGlobePanel countries={countries} />
        </div>
      )}
    </div>
  );
}
