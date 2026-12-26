import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  HelpCircle,
  Mail,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { resolvePublicSupportEmail } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { useApp } from "@/modules/shared/store";
import { buildSupportKnowledgeIndex, POPULAR_QUESTIONS } from "./knowledge-base";
import { answerSupportQuestion, compileKnowledgeIndex } from "./search-engine";
import type { AssistantLanguage, SupportAssistantReply } from "./types";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  reply?: SupportAssistantReply;
  createdAt: number;
}

const UI_COPY: Record<
  AssistantLanguage,
  {
    triggerLabel: string;
    triggerAria: string;
    title: string;
    subtitle: string;
    welcome: string;
    popularTitle: string;
    placeholder: string;
    sendAria: string;
    clearAria: string;
    closeAria: string;
    sourcesLabel: string;
    relatedLabel: string;
    consultationNote: string;
    writeSupportEmail: string;
  }
> = {
  uk: {
    triggerLabel: "Допомога",
    triggerAria: "Відкрити помічника підтримки ROVVELA",
    title: "Помічник ROVVELA",
    subtitle: "Пошук лише за офіційними матеріалами сайту",
    welcome:
      "Вітаю! Я текстовий помічник підтримки ROVVELA. Шукаю відповіді лише в офіційних правилах, інструкціях, публічних сторінках та опублікованих оголошеннях ROVVELA. Оберіть популярне питання або напишіть своє.",
    popularTitle: "Популярні питання",
    placeholder: "Поставте питання про ROVVELA…",
    sendAria: "Надіслати питання",
    clearAria: "Очистити чат",
    closeAria: "Закрити вікно допомоги",
    sourcesLabel: "Джерело",
    relatedLabel: "Корисні посилання",
    consultationNote: "Лише консультація · Помічник не виконує дій від імені користувача",
    writeSupportEmail: "Написати на пошту підтримки",
  },
  ru: {
    triggerLabel: "Помощь",
    triggerAria: "Открыть помощника поддержки ROVVELA",
    title: "Помощник ROVVELA",
    subtitle: "Поиск только по официальным материалам сайта",
    welcome:
      "Здравствуйте! Я текстовый помощник поддержки ROVVELA. Ищу ответы только в официальных правилах, инструкциях, публичных страницах и опубликованных объявлениях ROVVELA. Выберите популярный вопрос или напишите свой.",
    popularTitle: "Популярные вопросы",
    placeholder: "Задайте вопрос о ROVVELA…",
    sendAria: "Отправить вопрос",
    clearAria: "Очистить чат",
    closeAria: "Закрыть окно помощи",
    sourcesLabel: "Источник",
    relatedLabel: "Полезные ссылки",
    consultationNote: "Только консультация · Помощник не выполняет действий от имени пользователя",
    writeSupportEmail: "Написать в поддержку по почте",
  },
  en: {
    triggerLabel: "Help",
    triggerAria: "Open ROVVELA support assistant",
    title: "ROVVELA Support",
    subtitle: "Searches verified ROVVELA materials only",
    welcome:
      "Hello! I am the ROVVELA text support assistant. I search exclusively in official ROVVELA rules, guides, public pages, and published listings. Choose a popular question or type your own.",
    popularTitle: "Popular questions",
    placeholder: "Ask a question about ROVVELA…",
    sendAria: "Send question",
    clearAria: "Clear chat",
    closeAria: "Close help window",
    sourcesLabel: "Source",
    relatedLabel: "Related links",
    consultationNote: "Guidance only · Assistant cannot perform actions on your behalf",
    writeSupportEmail: "Email support",
  },
};

function renderParagraphs(text: string) {
  return text.split("\n").map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-1.5" />;
    return (
      <p key={idx} className="leading-relaxed">
        {trimmed}
      </p>
    );
  });
}

export function SupportAssistantWidget() {
  const app = useApp();
  const { locale } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const copy = UI_COPY[locale] ?? UI_COPY.uk;
  const supportEmail = resolvePublicSupportEmail(
    app.settings.operatorContactEmail,
    app.settings.supportEmail,
  );

  // Reactive strictly-public knowledge index: automatically stays in sync whenever
  // published listings, legal documents, disabled categories, regions, or public settings update.
  const compiledIndex = useMemo(() => {
    const docs = buildSupportKnowledgeIndex({
      listings: app.listings,
      legalDocs: app.legalDocs,
      regions: app.regions,
      disabledCategories: app.disabledCategories,
      settings: {
        platformName: app.settings.platformName,
        commissionPct: app.settings.commissionPct,
        commissionDueDays: app.settings.commissionDueDays,
        stayConfirmationWindowDays: app.settings.stayConfirmationWindowDays,
        supportEmail: app.settings.supportEmail,
        operatorContactEmail: app.settings.operatorContactEmail,
        operatorLegalName: app.settings.operatorLegalName,
        operatorStatus: app.settings.operatorStatus,
        operatorAddress: app.settings.operatorAddress,
      },
    });
    return compileKnowledgeIndex(docs);
  }, [
    app.listings,
    app.legalDocs,
    app.regions,
    app.disabledCategories,
    app.settings.platformName,
    app.settings.commissionPct,
    app.settings.commissionDueDays,
    app.settings.stayConfirmationWindowDays,
    app.settings.supportEmail,
    app.settings.operatorContactEmail,
    app.settings.operatorLegalName,
    app.settings.operatorStatus,
    app.settings.operatorAddress,
  ]);

  // Lift floating button above mobile bottom navigation on cabinet routes, map view, and sticky listing booking bar
  const isListingPage = pathname.startsWith("/listing/");
  const hasMobileBottomNav =
    pathname === "/" ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/host") ||
    pathname.startsWith("/control");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const askQuestion = (questionText: string) => {
    const clean = questionText.trim();
    if (!clean) return;

    const reply = answerSupportQuestion(compiledIndex, clean, {
      uiLocale: locale,
      supportEmail,
    });

    const ts = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: `u-${ts}`, role: "user", text: clean, createdAt: ts },
      { id: `a-${ts + 1}`, role: "assistant", text: reply.answer, reply, createdAt: ts + 1 },
    ]);
    setInput("");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    askQuestion(input);
  };

  return (
    <>
      {/* Floating launcher button in bottom-right corner */}
      {!open && (
        <div
          className={cn(
            "fixed right-3 z-30 transition-all sm:right-5",
            isListingPage
              ? "bottom-[5.5rem] lg:bottom-5"
              : hasMobileBottomNav
                ? "bottom-[4.85rem] md:bottom-5"
                : "bottom-4 md:bottom-5",
          )}
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={copy.triggerAria}
            data-testid="support-assistant-trigger"
            className="group flex h-11 items-center gap-2 rounded-full border border-white/25 bg-[#0F4C45] px-3.5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(15,76,69,0.34)] transition-all hover:bg-[#0B3B35] hover:shadow-[0_12px_32px_rgba(15,76,69,0.42)] active:scale-[0.98] sm:h-12 sm:px-4"
          >
            <MessageCircleQuestion className="size-4.5 shrink-0" aria-hidden="true" />
            <span>{copy.triggerLabel}</span>
          </button>
        </div>
      )}

      {/* Responsive text support chat window */}
      {open && (
        <section
          role="dialog"
          aria-label={copy.title}
          data-testid="support-assistant-dialog"
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden rounded-3xl border border-neutral-900/12 bg-white/95 shadow-[0_24px_60px_rgba(15,23,42,0.22)] backdrop-blur-xl",
            "inset-x-2 bottom-2 max-h-[82dvh] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[400px] sm:max-h-[min(78vh,620px)]",
          )}
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-2 border-b border-neutral-200/80 bg-[#0F4C45] px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white/15">
                <HelpCircle className="size-4.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-semibold leading-tight sm:text-sm">
                  {copy.title}
                </h2>
                <p className="truncate text-[13px] text-white/80 sm:text-[11px]">{copy.subtitle}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  aria-label={copy.clearAria}
                  title={copy.clearAria}
                  className="grid size-8 place-items-center rounded-lg text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={copy.closeAria}
                data-testid="support-assistant-close"
                className="grid size-8 place-items-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="size-4.5" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Messages & Popular Questions */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3.5 overflow-y-auto bg-neutral-50/70 px-3.5 py-3.5 text-sm"
          >
            {/* Welcome Card */}
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-3.5 text-[14.5px] leading-relaxed text-neutral-700 shadow-2xs sm:text-[13px]">
              <p>{copy.welcome}</p>

              {/* Popular Questions */}
              <div className="mt-3 border-t border-neutral-100 pt-2.5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 sm:text-[11px]">
                  {copy.popularTitle}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_QUESTIONS.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => askQuestion(q.query[locale] ?? q.query.uk)}
                      className="rounded-xl border border-[#0F4C45]/20 bg-[#0F4C45]/[0.05] px-3 py-2 text-left text-[13.5px] font-medium text-[#0F4C45] transition-colors hover:bg-[#0F4C45]/[0.12] active:scale-[0.99] sm:px-2.5 sm:py-1.5 sm:text-xs"
                    >
                      {q.label[locale] ?? q.label.uk}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Conversation History */}
            {messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#0F4C45] px-3.5 py-2.5 text-[14.5px] leading-relaxed text-white shadow-xs sm:text-[13px]">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              const reply = msg.reply;
              const replyCopy = UI_COPY[reply?.language ?? locale] ?? copy;

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[94%] space-y-2.5 rounded-2xl rounded-bl-md border border-neutral-200/90 bg-white p-3.5 text-[14.5px] text-neutral-800 shadow-2xs sm:text-[13px]">
                    {reply?.notice && (
                      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 p-2.5 text-[13.5px] leading-relaxed text-amber-950 sm:text-xs">
                        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-700 sm:size-3.5" />
                        <span>{reply.notice}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">{renderParagraphs(msg.text)}</div>

                    {/* Primary Sources */}
                    {reply && reply.sources.length > 0 && (
                      <div className="border-t border-neutral-100 pt-2.5">
                        <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                          <BookOpen className="size-3" aria-hidden="true" />
                          {replyCopy.sourcesLabel}
                        </p>
                        <div className="flex flex-col gap-1.5">
                          {reply.sources.map((src) => (
                            <Link
                              key={`${src.to}-${src.label}`}
                              to={src.to as never}
                              search={(src.search ?? {}) as never}
                              onClick={() => {
                                if (typeof window !== "undefined" && window.innerWidth < 640) {
                                  setOpen(false);
                                }
                              }}
                              className="group flex items-center justify-between gap-2 rounded-xl border border-[#0F4C45]/20 bg-[#0F4C45]/[0.04] px-2.5 py-2 text-xs font-medium text-[#0F4C45] transition-colors hover:bg-[#0F4C45]/[0.1]"
                            >
                              <span className="min-w-0 truncate">{src.label}</span>
                              <span className="flex shrink-0 items-center gap-1 text-[10px] text-[#0F4C45]/80">
                                {src.badge && (
                                  <span className="rounded bg-white/90 px-1.5 py-0.5 font-semibold">
                                    {src.badge}
                                  </span>
                                )}
                                <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Additional Related Links */}
                    {reply && reply.relatedSources.length > 0 && (
                      <div className="border-t border-neutral-100 pt-2">
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                          {replyCopy.relatedLabel}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {reply.relatedSources.map((src) => (
                            <Link
                              key={`${src.to}-${src.label}`}
                              to={src.to as never}
                              search={(src.search ?? {}) as never}
                              onClick={() => {
                                if (typeof window !== "undefined" && window.innerWidth < 640) {
                                  setOpen(false);
                                }
                              }}
                              className="inline-flex max-w-full items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-[#0F4C45]/30 hover:bg-[#0F4C45]/[0.05] hover:text-[#0F4C45]"
                            >
                              <span className="truncate">{src.label}</span>
                              <ExternalLink className="size-3 shrink-0 opacity-70" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Direct email fallback when no answer was found */}
                    {reply && !reply.found && (
                      <a
                        href={`mailto:${reply.supportEmail}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C45] hover:underline"
                      >
                        <Mail className="size-3.5" aria-hidden="true" />
                        {replyCopy.writeSupportEmail}: {reply.supportEmail}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Input form + read-only note */}
          <div className="border-t border-neutral-200/80 bg-white px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.65rem)] pt-2.5">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={copy.placeholder}
                aria-label={copy.placeholder}
                data-testid="support-assistant-input"
                maxLength={300}
                className="h-11 min-w-0 flex-1 rounded-xl border border-neutral-300 bg-neutral-50/70 px-3 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-[#0F4C45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C45]/15 sm:h-10 sm:text-sm"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim()}
                aria-label={copy.sendAria}
                data-testid="support-assistant-send"
                className="size-11 shrink-0 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35] disabled:opacity-45 sm:size-10"
              >
                <Send className="size-4" aria-hidden="true" />
              </Button>
            </form>
            <p className="mt-1.5 text-center text-xs text-neutral-400 sm:text-[10px]">
              {copy.consultationNote}
            </p>
          </div>
        </section>
      )}
    </>
  );
}
