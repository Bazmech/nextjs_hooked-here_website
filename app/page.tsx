import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  description:
    "Hooked Here is a catch log for course fishing and every other kind of angling. Keep photographs, notes, and a pin on the swim.",
  openGraph: {
    title: "Hooked Here",
    description: "Photograph the fish. Pin the swim.",
  },
};

export default function HomePage() {
  return (
    <div className="page">
      <section className="hero">
        <div>
          <p className="kicker">Catch log</p>
          <h1>Where it took the bait.</h1>
          <p className="lede">
            Hooked Here keeps the photograph with the place. It is shaped around course
            fishing — stillwaters, swims, and the early light on the lake — and it works
            the same way on a river, a pier, or a boat. Only the picture is required.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-brass" href="/sign-up">
              Start a log
            </Link>
            <Link className="btn btn-quiet" href="/catchlog">
              Read the catch log
            </Link>
          </div>
        </div>
        <div className="stillwater" aria-hidden="true">
          <span className="stillwater-reed r1" />
          <span className="stillwater-reed r2" />
          <span className="stillwater-reed r3" />
          <span className="stillwater-reed r4" />
          <span className="stillwater-reed r5" />
          <span className="stillwater-pin" />
        </div>
      </section>
      <section className="steps" aria-label="How it works">
        <article className="step">
          <strong>Open a log</strong>
          <p>Name the session. It starts private, so the bank stays yours until you say otherwise.</p>
        </article>
        <article className="step">
          <strong>Add the photograph</strong>
          <p>
            If the picture remembers where it was taken, that becomes the pin. Drag it if the
            swim was a few yards off.
          </p>
        </article>
        <article className="step">
          <strong>Share the address</strong>
          <p>
            Public logs appear on the catch log. A private log can still be opened by anyone
            you give the link, and you can rotate that link whenever you want.
          </p>
        </article>
      </section>
    </div>
  );
}
