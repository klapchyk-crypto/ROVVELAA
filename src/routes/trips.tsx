import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

function LegacyTripsRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    void navigate({ to: "/account/trips", replace: true });
  }, [navigate]);

  return (
    <div className="rovvela-canvas flex min-h-screen flex-col items-center justify-center gap-3 p-6">
      <div className="size-7 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" />
      <Link to="/account/trips" className="text-sm font-medium text-[#0F4C45] underline">
        Перейти до поїздок
      </Link>
    </div>
  );
}

export const Route = createFileRoute("/trips")({
  head: () => ({
    meta: [{ title: "Мої поїздки — ROVVELA" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: LegacyTripsRedirect,
});
