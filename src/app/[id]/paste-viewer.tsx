"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CopyPasteButton from "./copy-paste-button";

interface PasteView {
  id: string;
  content: string;
  createdAt: string;
  expiresAt: string | null;
  maxViews: number | null;
  viewCount: number;
  remainingViews: number | null;
}

type PasteState =
  | { status: "loading" }
  | { status: "ready"; paste: PasteView }
  | { status: "unavailable" }
  | { status: "error"; message: string };

function BrandHeader() {
  return (
    <header className="topbar">
      <Link aria-label="Pastebin Lite home" className="brand" href="/">
        <span aria-hidden="true" className="brand-mark"><span /><span /><span /></span>
        <span>pastebin<span className="brand-lite">lite</span></span>
      </Link>
      <span className="topbar-note">A quiet place for your text</span>
    </header>
  );
}

async function requestPaste(id: string): Promise<PasteView | null> {
  const response = await fetch(`/api/pastes/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  const result = await response.json();

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(result.error?.message ?? "Could not retrieve this paste.");
  }
  return result.data as PasteView;
}

export default function PasteViewer({ id }: { id: string }) {
  const [state, setState] = useState<PasteState>({ status: "loading" });
  const requestRef = useRef<{ id: string; promise: Promise<PasteView | null> } | null>(null);

  useEffect(() => {
    let active = true;
    if (requestRef.current?.id !== id) {
      requestRef.current = { id, promise: requestPaste(id) };
      setState({ status: "loading" });
    }

    requestRef.current.promise.then((paste) => {
      if (active) {
        setState(paste ? { status: "ready", paste } : { status: "unavailable" });
      }
    }).catch((error: unknown) => {
      if (active) {
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "Could not retrieve this paste.",
        });
      }
    });

    return () => {
      active = false;
    };
  }, [id]);

  if (state.status === "loading") {
    return <main className="loading-placeholder" aria-live="polite">Opening your paste…</main>;
  }

  if (state.status === "unavailable" || state.status === "error") {
    return (
      <main className="paste-page">
        <BrandHeader />
        <section className="not-found-state">
          <div className="not-found-icon" aria-hidden="true">· · ·</div>
          <h1>{state.status === "unavailable" ? "This paste has wandered off." : "We couldn’t open this paste."}</h1>
          <p role={state.status === "error" ? "alert" : undefined}>
            {state.status === "unavailable"
              ? "It may have expired, reached its view limit, or the link may not be quite right."
              : state.message}
          </p>
          <Link href="/">Make a new paste</Link>
        </section>
      </main>
    );
  }

  const { paste } = state;
  return (
    <main className="paste-page">
      <BrandHeader />
      <section className="paste-page-main">
        <div className="paste-page-heading">
          <div>
            <div className="eyebrow"><span /> SHARED PASTE</div>
            <h1>A little something to read.</h1>
            <p>Created {new Date(paste.createdAt).toLocaleString()}.</p>
          </div>
          <div className="view-badges">
            {paste.remainingViews !== null && (
              <span className="view-badge">
                <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M2.2 10s2.8-5 7.8-5 7.8 5 7.8 5-2.8 5-7.8 5-7.8-5-7.8-5Z" /><circle cx="10" cy="10" r="2.2" /></svg>
                {paste.remainingViews} {paste.remainingViews === 1 ? "view" : "views"} left
              </span>
            )}
            {paste.expiresAt && (
              <span className="view-badge">Expires {new Date(paste.expiresAt).toLocaleDateString()}</span>
            )}
          </div>
        </div>
        <article className="paste-content-card">
          <div className="paste-content-bar">
            <span>Plain text</span>
            <CopyPasteButton content={paste.content} />
          </div>
          <pre className="paste-content">{paste.content}</pre>
        </article>
        <Link className="paste-back-link" href="/">← <span>Create your own paste</span></Link>
      </section>
    </main>
  );
}
