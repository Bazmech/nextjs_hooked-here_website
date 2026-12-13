import { Suspense, type ReactNode } from "react";
import { FishingStack } from "@/components/fishing-stack";
import { RegionSelector, RegionSelectorFallback } from "@/components/region-selector";

export default function FishingLayout({ children }: { children: ReactNode }) {
  return (
    <FishingStack
      selector={
        <div className="page">
          <Suspense fallback={<RegionSelectorFallback />}>
            <RegionSelector />
          </Suspense>
        </div>
      }
    >
      {children}
    </FishingStack>
  );
}
