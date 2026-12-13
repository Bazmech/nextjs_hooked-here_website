"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function FishingStack({
  selector,
  children,
}: {
  selector: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const covered = pathname === "/UK";

  return (
    <>
      <div inert={covered ? true : undefined}>{selector}</div>
      {children}
    </>
  );
}
