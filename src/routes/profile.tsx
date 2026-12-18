import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

function LegacyProfileRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    void navigate({ to: "/account/profile", replace: true });
  }, [navigate]);

  return (
    <div className="rovvela-canvas flex min-h-screen items-center justify-center p-6">
      <div className="size-7 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" />
    </div>
  );
}

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [{ title: "Мій профіль — ROVVELA" }, { name: "robots", content: "noindex" }],
  }),
  component: LegacyProfileRedirect,
});
