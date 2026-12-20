import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";

import "./styles.css";
import { getCanonicalProductionRedirectUrl, normalizeSpaInitialPath } from "./lib/site-config";
import { getRouter } from "./router";

let redirectingToCanonical = false;

if (typeof window !== "undefined") {
  const canonicalHref = getCanonicalProductionRedirectUrl(window.location);
  if (canonicalHref) {
    redirectingToCanonical = true;
    window.location.replace(canonicalHref);
  } else {
    const normalizedUrl = normalizeSpaInitialPath(
      window.location.pathname,
      window.location.search,
      window.location.hash,
    );
    if (normalizedUrl) {
      window.history.replaceState(null, "", normalizedUrl);
    }
  }
}

if (!redirectingToCanonical) {
  const router = getRouter();

  const syncDocumentTitle = () => {
    const matches = router.state.matches;
    for (let i = matches.length - 1; i >= 0; i -= 1) {
      const metaList = matches[i]?.meta;
      if (!Array.isArray(metaList)) continue;
      for (const item of metaList) {
        if (item && typeof item === "object" && "title" in item && typeof item.title === "string") {
          document.title = item.title;
          return;
        }
      }
    }
  };

  router.subscribe("onResolved", syncDocumentTitle);

  const container = document.getElementById("root");
  if (!container) {
    throw new Error("Root element #root not found");
  }

  createRoot(container).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );

  if (typeof document !== "undefined") {
    const splash = document.getElementById("rovvela-splash");
    if (splash) {
      splash.classList.add("is-hidden");
      window.setTimeout(() => splash.remove(), 280);
    }
  }
}
