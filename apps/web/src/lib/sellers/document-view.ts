import type { DocumentSummary } from "./api-client";
import { formatDate } from "./format";

export type DocumentView = { title: string; detail: string; expired: boolean; notice?: string };

const TITLES = { government_id: "Government ID", bank_statement: "Bank statement" } as const;

export function documentView(doc: DocumentSummary, now: Date): DocumentView {
  const expired = doc.expired || now.getTime() > new Date(doc.viewableUntil).getTime();
  const stored = `Stored ${formatDate(doc.storedAt)}`;
  return {
    title: TITLES[doc.kind],
    expired,
    detail: expired ? stored : `${stored} · viewable until ${formatDate(doc.viewableUntil)}`,
    notice: expired
      ? "This document is no longer available to view. Documents are kept for 10 years, 10 months and 1 day under the platform data retention policy."
      : undefined,
  };
}
