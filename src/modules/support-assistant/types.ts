import type { Locale } from "@/lib/i18n";
import type { CategoryId, LegalDocument, Listing, Region, Settings } from "@/modules/shared/types";

export type AssistantLanguage = Locale; // "uk" | "ru" | "en"

export type KnowledgeSourceType =
  | "page"
  | "legal"
  | "guide"
  | "faq"
  | "category"
  | "listing";

export interface LocalizedText {
  uk: string;
  ru: string;
  en: string;
}

export interface SupportSourceLink {
  label: string;
  to: string;
  search?: Record<string, string>;
  sourceType: KnowledgeSourceType;
  badge?: string;
}

export interface KnowledgeDocument {
  id: string;
  sourceType: KnowledgeSourceType;
  title: LocalizedText;
  answer: LocalizedText;
  /** Additional searchable body text (e.g., full legal clause or listing description). */
  searchableText: string;
  /** Multilingual keywords & synonyms for reliable retrieval without external AI APIs. */
  keywords: string[];
  /** Internal ROVVELA route path for the primary source. */
  url: string;
  /** Optional query params (e.g. { category: "hostel" }). */
  urlSearch?: Record<string, string>;
  sourceLabel: LocalizedText;
  /** Secondary related ROVVELA links relevant to this document. */
  relatedLinks?: Array<{
    url: string;
    urlSearch?: Record<string, string>;
    label: LocalizedText;
    sourceType: KnowledgeSourceType;
  }>;
  /** Optional priority multiplier (defaults to 1). */
  priority?: number;
  updatedAt?: string;
}

/**
 * Strictly whitelisted PUBLIC subset of platform state.
 * Private collections (users, bookings, payments, payouts, messages, threads,
 * tickets, audit logs, commissions, legal consents, drafts, bank IBAN/cards)
 * are intentionally excluded by type and can NEVER enter the search index.
 */
export interface PublicKnowledgeSource {
  listings: ReadonlyArray<
    Pick<
      Listing,
      | "id"
      | "category"
      | "status"
      | "isDemo"
      | "isTest"
      | "deletedAt"
      | "title"
      | "description"
      | "city"
      | "region"
      | "price"
      | "currency"
      | "guests"
      | "sleeps"
      | "bedrooms"
      | "beds"
      | "bathrooms"
      | "amenities"
      | "features"
      | "minNights"
      | "cancellation"
      | "checkIn"
      | "checkOut"
      | "acceptedPaymentMethods"
      | "rating"
      | "reviewsCount"
      | "updatedAt"
    >
  >;
  legalDocs: ReadonlyArray<LegalDocument>;
  regions: ReadonlyArray<Pick<Region, "id" | "name" | "enabled">>;
  disabledCategories: ReadonlyArray<CategoryId>;
  settings: Partial<
    Pick<
      Settings,
      | "platformName"
      | "commissionPct"
      | "commissionDueDays"
      | "stayConfirmationWindowDays"
      | "supportEmail"
      | "operatorContactEmail"
      | "operatorLegalName"
      | "operatorStatus"
      | "operatorAddress"
    >
  >;
}

export interface SupportSearchMatch {
  doc: KnowledgeDocument;
  score: number;
  matchedTerms: string[];
}

export interface SupportAssistantReply {
  found: boolean;
  language: AssistantLanguage;
  answer: string;
  /** Optional read-only / privacy notice prepended when user requested an action or private data. */
  notice?: string;
  /** Primary verified sources backing the answer. */
  sources: SupportSourceLink[];
  /** Additional relevant materials when several entries match. */
  relatedSources: SupportSourceLink[];
  /** Official support email from public ROVVELA settings. */
  supportEmail: string;
  /** True when the query asked for private user/account data and was blocked. */
  blockedPrivateRequest?: boolean;
  /** True when the query asked the assistant to perform an account/booking action. */
  readOnlyActionNotice?: boolean;
}

export interface PopularQuestion {
  id: string;
  label: LocalizedText;
  query: LocalizedText;
}
