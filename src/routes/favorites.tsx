import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

function LegacyFavoritesRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    void navigate({ to: "/account/favorites", replace: true });
  }, [navigate]);

  return (
    <div className="rovvela-canvas flex min-h-screen items-center justify-center p-6">
      <div className="size-7 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" />
    </div>
  );
}

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [{ title: "Обране — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: LegacyFavoritesRedirect,
});
