"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { useEffect, useState, type ReactNode } from "react";

const light = {
  colorPrimary: "#2f5d3a",
  colorBackground: "#fffaf1",
  colorText: "#1c2418",
  colorInputBackground: "#fffaf1",
  colorInputText: "#1c2418",
  borderRadius: "14px",
  fontFamily: "var(--font-outfit), sans-serif",
};

const dark = {
  colorPrimary: "#8fbf7a",
  colorBackground: "#18211c",
  colorText: "#e7efe4",
  colorInputBackground: "#101614",
  colorInputText: "#e7efe4",
  borderRadius: "14px",
  fontFamily: "var(--font-outfit), sans-serif",
};

export function Providers({ children }: { children: ReactNode }) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const read = () => {
      setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  if (!publishableKey) return children;

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/log"
      signUpFallbackRedirectUrl="/log"
      afterSignOutUrl="/"
      appearance={{
        variables: theme === "dark" ? dark : light,
        options: {
          logoImageUrl: "/icon.svg",
          logoLinkUrl: "/",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
