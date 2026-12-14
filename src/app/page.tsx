"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const expirationOptions = [
  { label: "Never", value: "" },
  { label: "1 hour", value: "1" },
  { label: "1 day", value: "24" },
  { label: "7 days", value: "168" },
  { label: "30 days", value: "720" },
];

export default function Home() {
  const [content, setContent] = useState("");
  const [expiration, setExpiration] = useState("");
  const [maxViews, setMaxViews] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setShareUrl("");

    if (!content.trim()) {
      setError("Add some text before creating your paste.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/pastes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          ...(expiration
            ? {
                expiresAt: new Date(
                  Date.now() + Number(expiration) * 60 * 60 * 1000,
                ).toISOString(),
              }
            : {}),
          ...(maxViews ? { maxViews: Number(maxViews) } : {}),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message ?? "Could not create your paste.");
      }

      setShareUrl(result.data.url);
      setCopied(false);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setError("Could not copy the link. Select and copy it instead.");
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link aria-label="Pastebin Lite home" className="brand" href="/">
          <span aria-hidden="true" className="brand-mark">
            <span />
            <span />
            <span />
          </span>
          <span>pastebin<span className="brand-lite">lite</span></span>
        </Link>
        <span className="topbar-note">A quiet place for your text</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> SIMPLE. PRIVATE. SHAREABLE.</div>
        <h1>Keep the good bits.</h1>
        <p>Drop in a snippet, get a link. No account, no fuss.</p>
      </section>

      <section aria-label="Create a paste" className="editor-card">
        <form onSubmit={handleSubmit}>
          <div className="editor-heading">
            <div>
              <span className="field-kicker">NEW PASTE</span>
              <h2>Your words, ready to travel.</h2>
            </div>
            <span className="secure-label"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9v7h-9z" /></svg> Unlisted by default</span>
          </div>

          <label className="visually-hidden" htmlFor="paste-content">Paste content</label>
          <textarea
            autoCapitalize="off"
            autoCorrect="off"
            className="paste-editor"
            id="paste-content"
            maxLength={1_000_000}
            onChange={(event) => setContent(event.target.value)}
            placeholder={"Paste your text here...\n\nCode snippets, notes, little bits worth keeping."}
            spellCheck={false}
            value={content}
          />

          <div className="editor-footer">
            <span className="character-count">{content.length.toLocaleString()} / 1,000,000 characters</span>
            <span className="editor-hint"><span className="hint-dot" /> Plain text, always</span>
          </div>

          <div className="form-divider" />
          <div className="options-row">
            <label className="option-field" htmlFor="expiration">
              <span className="option-icon clock-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" /><path d="M10 6v4l2.5 1.5" /></svg>
              </span>
              <span className="option-copy"><strong>Expiration</strong><small>Choose how long it lives</small></span>
              <select id="expiration" onChange={(event) => setExpiration(event.target.value)} value={expiration}>
                {expirationOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>

            <label className="option-field views-field" htmlFor="max-views">
              <span className="option-icon eye-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20"><path d="M2.2 10s2.8-5 7.8-5 7.8 5 7.8 5-2.8 5-7.8 5-7.8-5-7.8-5Z" /><circle cx="10" cy="10" r="2.2" /></svg>
              </span>
              <span className="option-copy"><strong>View limit</strong><small>Optional, one view at a time</small></span>
              <input
                id="max-views"
                max={2_147_483_647}
                min={1}
                onChange={(event) => setMaxViews(event.target.value)}
                placeholder="Unlimited"
                type="number"
                value={maxViews}
              />
            </label>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="submit-row">
            <span className="share-note"><span className="share-note-icon">↗</span> Only people with your link can see it.</span>
            <button className="create-button" disabled={isSubmitting} type="submit">
              {isSubmitting ? <><span className="button-spinner" /> Creating…</> : <>Create paste <span aria-hidden="true">↗</span></>}
            </button>
          </div>
        </form>

        {shareUrl && (
          <div aria-live="polite" className="success-panel">
            <div className="success-copy">
              <span className="success-check" aria-hidden="true">✓</span>
              <div><strong>Your paste is ready.</strong><span>Share this link with whoever needs it.</span></div>
            </div>
            <div className="share-link-row">
              <a href={shareUrl}>{shareUrl}</a>
              <button className="copy-button" onClick={copyLink} type="button">{copied ? "Copied ✓" : "Copy link"}</button>
            </div>
          </div>
        )}
      </section>

      <footer className="page-footer">
        <span>Made for the moments when copy &amp; paste isn’t enough.</span>
        <span>PASTEBIN LITE <span className="footer-separator">·</span> JUST TEXT</span>
      </footer>
    </main>
  );
}
