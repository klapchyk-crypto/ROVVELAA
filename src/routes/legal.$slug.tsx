import { createFileRoute } from "@tanstack/react-router";
import { buildCanonicalUrl } from "@/lib/site-config";
import { LEGAL_DOC_MAP, resolveLegalDocSlug } from "@/modules/shared/legal-defaults";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const LegalDocPage = lazyRoute(() => import("@/modules/shared/pages/LegalPages"), "LegalDocPage");

export const Route = createFileRoute("/legal/$slug")({
  head: ({ params }) => {
    const resolved = resolveLegalDocSlug(params.slug);
    const doc = resolved ? LEGAL_DOC_MAP[resolved] : undefined;
    const canonical = buildCanonicalUrl(
      `/legal/${encodeURIComponent(resolved ?? params.slug)}`,
    );
    const title = doc ? `${doc.title} — ROVVELA` : "Юридичний документ — ROVVELA";
    const description =
      doc?.summary ?? "Правила та політики платформи ROVVELA (Україна та принципи GDPR).";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: LegalDocPage,
});
