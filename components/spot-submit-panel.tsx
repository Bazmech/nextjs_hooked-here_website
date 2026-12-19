import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { SpotSubmitForm } from "@/components/spot-submit-form";
import { clerkConfigured } from "@/lib/clerk-config";
import { listFishingCountries } from "@/lib/fishing-country-queries";
import { OTHER_SPOT_KINDS, spotKindLabel } from "@/lib/fishing-spot-submit";
import { worldCountries } from "@/lib/world-countries";

const defaultKinds = OTHER_SPOT_KINDS.map((kind) => ({
  kind,
  label: spotKindLabel(kind),
}));

export async function SpotSubmitPanel({
  defaultCountry,
  signInPath = "/spots",
}: {
  defaultCountry?: string;
  signInPath?: string;
}) {
  if (!clerkConfigured()) {
    return (
      <section className="panel spot-submit">
        <h2>Submit a place to fish</h2>
        <p>Sign-in is not connected in this environment yet.</p>
      </section>
    );
  }

  const { userId } = await auth();
  const enabled = await listFishingCountries();
  const kindsByCountry = Object.fromEntries(
    enabled.map((country) => [country.code, country.kinds]),
  );

  return (
    <section className="panel spot-submit">
      <h2>Submit a place to fish</h2>
      <p>
        Choose the country, then add the same details as the places already on the maps: name, pin
        type, latitude, longitude, and an optional note and website. Submissions are reviewed before
        they appear.
      </p>
      {userId ? (
        <SpotSubmitForm
          countries={worldCountries}
          kindsByCountry={kindsByCountry}
          defaultKinds={defaultKinds}
          defaultCountry={defaultCountry}
        />
      ) : (
        <p>
          <Link href={`/sign-in?redirect_url=${encodeURIComponent(signInPath)}`}>Sign in</Link> to
          submit a place to fish.
        </p>
      )}
    </section>
  );
}
