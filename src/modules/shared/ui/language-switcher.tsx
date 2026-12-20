import { Check, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SUPPORTED_LOCALES, useI18n, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const current = SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0]!;

  const handleSelect = (code: Locale) => {
    setLocale(code);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        data-testid="language-switcher"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("common.language")}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white/85 font-semibold text-neutral-800 shadow-2xs transition-colors hover:bg-white",
          compact ? "h-10 px-2.5 text-xs" : "h-10 px-3 text-xs",
        )}
      >
        <Globe className="size-3.5 text-[#0F4C45]" />
        <span className="tracking-wide uppercase">{current.short}</span>
      </button>

      {open && (
        <div
          role="menu"
          data-testid="language-switcher-menu"
          aria-label={t("common.language")}
          className="absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-neutral-200/90 bg-white p-1.5 shadow-xl"
        >
          {SUPPORTED_LOCALES.map((item) => {
            const active = item.code === locale;
            return (
              <button
                key={item.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                data-testid={`lang-option-${item.code}`}
                onClick={() => handleSelect(item.code)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                  active
                    ? "bg-emerald-50 font-semibold text-[#0F4C45]"
                    : "text-neutral-700 hover:bg-neutral-100",
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold opacity-75">{item.short}</span>
                  <span>{item.label}</span>
                </span>
                {active && <Check className="size-4 text-[#0F4C45]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
