"use client";

import { useCallback, useEffect, useState } from "react";
import { sellersApi, type DocumentList } from "@/lib/sellers/api-client";
import { documentView } from "@/lib/sellers/document-view";

export default function DocumentsPage() {
  const [data, setData] = useState<DocumentList>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [viewError, setViewError] = useState<string>();

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      setData(await sellersApi.documents());
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function view(id: string) {
    setViewError(undefined);
    try {
      const blob = await sellersApi.documentBlob(id);
      if (!["application/pdf", "image/jpeg", "image/png"].includes(blob.type)) {
        throw new Error("This document type cannot be opened in the browser.");
      }
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      setViewError(error instanceof Error ? error.message : "The document did not open. Try again.");
    }
  }

  const now = new Date();
  const views = data?.documents.map((doc) => ({ doc, view: documentView(doc, now) })) ?? [];

  return (
    <div className="container stack-lg">
      <div className="page-head">
        <h1>Identity documents</h1>
      </div>

      {data?.storageReview === "approved" ? (
        <div className="alert alert-success" role="status">
          <strong>Storage security review: approved.</strong> Documents are stored encrypted and only released to
          authorised users.
        </div>
      ) : data ? (
        <div className="alert alert-info" role="status">
          <strong>Storage security review: not yet approved.</strong> Documents are stored encrypted and only
          released to authorised users.
        </div>
      ) : null}

      {viewError ? (
        <div className="alert alert-danger" role="alert">
          {viewError}
        </div>
      ) : null}

      {loadFailed ? (
        <div className="alert alert-danger" role="alert">
          <strong>Documents did not load.</strong> Check your connection and try again.
          <div style={{ marginTop: "var(--space-2)" }}>
            <button className="btn btn-secondary btn-sm" onClick={() => void load()}>
              Retry
            </button>
          </div>
        </div>
      ) : !data ? (
        <div className="card stack" aria-busy="true">
          <div className="skeleton" />
          <div className="skeleton" style={{ width: "80%" }} />
        </div>
      ) : (
        <div className="card stack">
          {views.map(({ doc, view: v }) => (
            <div key={doc.id} className="stack">
              <div className="doc-row">
                <div>
                  <strong>{v.title}</strong>
                  {v.expired ? <> <span className="badge badge-neutral">Expired</span></> : null}
                  <div className="text-sm text-muted">{v.detail}</div>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={v.expired}
                  aria-disabled={v.expired}
                  aria-label={`View ${v.title}`}
                  onClick={() => void view(doc.id)}
                >
                  View document
                </button>
              </div>
              {v.notice ? (
                <div className="alert alert-warning" role="status">
                  {v.notice}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
