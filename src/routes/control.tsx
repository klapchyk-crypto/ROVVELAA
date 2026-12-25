import { createFileRoute } from "@tanstack/react-router";
import { lazyRoute } from "@/modules/shared/ui/lazy-route";

const AdminLayout = lazyRoute(
  () => import("@/cabinets/admin/AdminLayout"),
  "AdminLayout",
);

export const Route = createFileRoute("/control")({
  head: () => ({
    meta: [
      { title: "ROVVELA CONTROL — адміністративна панель" },
      { name: "description", content: "Адміністративна панель управління платформою ROVVELA." },
      { property: "og:title", content: "ROVVELA CONTROL — адміністративна панель" },
      { property: "og:description", content: "Управління туристичною платформою ROVVELA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});
