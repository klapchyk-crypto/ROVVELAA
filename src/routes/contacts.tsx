import { createFileRoute } from "@tanstack/react-router";
import { buildCanonicalUrl } from "@/lib/site-config";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const ContactsPage = lazyRoute(
  () => import("@/modules/travel/pages/ContactsPage"),
  "ContactsPage",
);

export const Route = createFileRoute("/contacts")({
  head: () => {
    const canonical = buildCanonicalUrl("/contacts");
    const description =
      "Контакти та служба підтримки ROVVELA: офіційна електронна пошта, відомості про оператора платформи та юридичні документи.";
    return {
      meta: [
        { title: "Контакти — ROVVELA" },
        { name: "description", content: description },
        { property: "og:title", content: "Контакти — ROVVELA" },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: ContactsPage,
});
