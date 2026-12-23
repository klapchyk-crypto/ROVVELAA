import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Info,
  ListTree,
  ShieldCheck,
} from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import { fmtDate } from "../format";
import {
  interpolateOperatorRequisites,
  LEGAL_EDITION_LABEL,
  LEGAL_FOOTER_BRAND,
  parseLegalDocumentContent,
  resolveLegalDocSlug,
} from "../legal-defaults";
import type { LegalDocument, Settings } from "../types";
import { CookiePreferencesCard } from "./cookie-banner";

const INLINE_TOKEN_RE =
  /(\/legal\/[a-z-]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|https?:\/\/[^\s)]+|\[[^\]]{3,120}\])/g;

function renderFormattedLine(text: string): ReactNode {
  const parts = text.split(INLINE_TOKEN_RE);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith("/legal/")) {
      const slug = resolveLegalDocSlug(part.slice("/legal/".length));
      if (slug) {
        return (
          <Link
            key={idx}
            to="/legal/$slug"
            params={{ slug }}
            className="break-words font-medium text-[#0F4C45] underline underline-offset-2 hover:text-[#0B3B35]"
          >
            {part}
          </Link>
        );
      }
    }
    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(part)) {
      return (
        <a
          key={idx}
          href={`mailto:${part}`}
          className="break-all font-medium text-[#0F4C45] underline underline-offset-2 hover:text-[#0B3B35]"
        >
          {part}
        </a>
      );
    }
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-medium text-[#0F4C45] underline underline-offset-2 hover:text-[#0B3B35]"
        >
          {part}
        </a>
      );
    }
    if (part.startsWith("[") && part.endsWith("]")) {
      return (
        <span
          key={idx}
          className="inline rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-950 ring-1 ring-amber-200/80"
        >
          {part}
        </span>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function audienceBadgeLabel(audience: LegalDocument["audience"]): string {
  if (audience === "host") return "Для власників житла";
  if (audience === "traveler") return "Для мандрівників";
  return "Для всіх користувачів";
}

export interface LegalDocumentReaderProps {
  doc: LegalDocument;
  settings?: Partial<Settings>;
  legacyRedirectedFrom?: string | null;
  className?: string;
  compactHeader?: boolean;
}

/**
 * Mobile-first, accessible legal document reader with structured sections,
 * collapsible section jump navigation, wrapped URLs/emails, and zero horizontal overflow.
 */
export function LegalDocumentReader({
  doc,
  settings,
  legacyRedirectedFrom,
  className = "",
  compactHeader = false,
}: LegalDocumentReaderProps) {
  const [tocOpen, setTocOpen] = useState(false);

  const interpolated = interpolateOperatorRequisites(doc.content, settings);
  const parsed = parseLegalDocumentContent(interpolated);

  const handleJump = (sectionId: string) => {
    setTocOpen(false);
    if (typeof document === "undefined") return;
    const el = document.getElementById(`${doc.slug}-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <article
      data-testid={`legal-reader-${doc.slug}`}
      className={`min-w-0 max-w-full overflow-x-clip rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-xs sm:rounded-3xl sm:p-7 ${className}`}
    >
      {/* Document Header */}
      <header className="space-y-3 border-b border-neutral-200/80 pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
          <span className="inline-flex items-center rounded-md bg-[#0F4C45]/10 px-2 py-0.5 font-semibold text-[#0F4C45]">
            Версія v{doc.version}
          </span>
          <span className="inline-flex items-center rounded-md bg-neutral-100 px-2 py-0.5 font-medium text-neutral-700">
            {audienceBadgeLabel(doc.audience)}
          </span>
          <span className="inline-flex items-center rounded-md bg-neutral-100 px-2 py-0.5 text-neutral-600">
            Українська (UK)
          </span>
        </div>

        <h1
          className={`min-w-0 break-words font-display font-bold tracking-tight text-neutral-950 ${
            compactHeader
              ? "text-xl leading-snug sm:text-2xl"
              : "text-2xl leading-snug sm:text-[28px] sm:leading-tight"
          }`}
        >
          {doc.title}
        </h1>

        {doc.summary && (
          <p className="text-sm leading-relaxed text-neutral-600 sm:text-[15px]">{doc.summary}</p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-neutral-500">
          {doc.effectiveDate && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5 shrink-0" />
              Чинна редакція з {fmtDate(doc.effectiveDate)}
            </span>
          )}
          <span>Оновлено: {fmtDate(doc.updatedAt)}</span>
          {doc.isMandatory && (
            <span className="inline-flex items-center gap-1 text-[#0F4C45]">
              <ShieldCheck className="size-3.5 shrink-0" />
              Обов&apos;язковий документ
            </span>
          )}
        </div>
      </header>

      {/* Legacy redirect info banner */}
      {legacyRedirectedFrom && legacyRedirectedFrom !== doc.slug && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 p-3.5 text-xs leading-relaxed text-sky-950">
          <Info className="mt-0.5 size-4 shrink-0 text-sky-700" />
          <p className="min-w-0 break-words">
            Документ за попереднім посиланням (<code className="font-mono">{legacyRedirectedFrom}</code>
            ) об&apos;єднано у цю актуальну редакцію для усунення дублювань. Усі попередні згоди
            користувачів збережено в історії.
          </p>
        </div>
      )}

      {/* Mobile & desktop section navigation */}
      {parsed.sections.length > 1 && (
        <nav
          aria-label="Навігація по розділах документа"
          className="mt-5 rounded-xl border border-neutral-200/80 bg-neutral-50/80 p-3 sm:p-4"
        >
          <button
            type="button"
            onClick={() => setTocOpen((v) => !v)}
            aria-expanded={tocOpen}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-sm font-semibold text-neutral-900 sm:min-h-0"
          >
            <span className="flex items-center gap-2">
              <ListTree className="size-4 shrink-0 text-[#0F4C45]" />
              Зміст документа ({parsed.sections.length} розділів)
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C45] sm:hidden">
              {tocOpen ? (
                <>
                  Згорнути <ChevronUp className="size-4" />
                </>
              ) : (
                <>
                  Розгорнути <ChevronDown className="size-4" />
                </>
              )}
            </span>
          </button>

          <ol
            className={`mt-2.5 grid gap-1 sm:grid-cols-2 ${
              tocOpen ? "grid" : "hidden sm:grid"
            }`}
          >
            {parsed.sections.map((section) => (
              <li key={section.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => handleJump(section.id)}
                  className="flex min-h-[40px] w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs leading-snug text-neutral-700 transition-colors hover:bg-white hover:text-[#0F4C45] sm:min-h-[34px]"
                >
                  <span className="min-w-0 break-words">{section.heading}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Structured Legal Content */}
      <div className="mt-6 max-w-3xl space-y-7 text-[15px] leading-7 text-neutral-800 [overflow-wrap:anywhere] sm:text-base sm:leading-7">
        {parsed.introParagraphs.length > 0 && (
          <div className="space-y-3">
            {parsed.introParagraphs.map((paragraph, idx) => (
              <p key={idx} className="min-w-0 break-words">
                {renderFormattedLine(paragraph)}
              </p>
            ))}
          </div>
        )}

        {parsed.sections.map((section) => (
          <section
            key={section.id}
            id={`${doc.slug}-${section.id}`}
            className="scroll-mt-24 space-y-3"
          >
            <h2 className="min-w-0 break-words border-b border-neutral-200/70 pb-2 font-display text-base font-semibold tracking-tight text-neutral-950 sm:text-lg">
              {section.heading}
            </h2>

            {section.blocks.map((block, bIdx) =>
              block.type === "list" ? (
                <ul
                  key={bIdx}
                  className="space-y-2 pl-4 text-[14.5px] leading-7 text-neutral-700 sm:text-[15.5px]"
                >
                  {block.items.map((item, iIdx) => (
                    <li key={iIdx} className="relative pl-2">
                      <span
                        aria-hidden="true"
                        className="absolute -left-2.5 top-[0.72em] size-1.5 rounded-full bg-[#0F4C45]/70"
                      />
                      <span className="min-w-0 break-words">{renderFormattedLine(item)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div key={bIdx} className="space-y-2.5">
                  {block.items.map((line, pIdx) => (
                    <p key={pIdx} className="min-w-0 break-words">
                      {renderFormattedLine(line)}
                    </p>
                  ))}
                </div>
              ),
            )}
          </section>
        ))}
      </div>

      {/* Inline interactive Cookie settings on /legal/cookies */}
      {doc.slug === "cookies" && (
        <div className="mt-8 border-t border-neutral-200/80 pt-6">
          <CookiePreferencesCard />
        </div>
      )}

      {/* Unified Legal Document Footer */}
      <footer
        data-testid="legal-doc-footer"
        className="mt-8 flex flex-col gap-1 border-t border-neutral-200/80 pt-5 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between"
      >
        <span className="font-semibold text-neutral-700">{LEGAL_FOOTER_BRAND}</span>
        <span>{LEGAL_EDITION_LABEL}</span>
      </footer>
    </article>
  );
}
