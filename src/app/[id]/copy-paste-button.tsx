"use client";

import { useState } from "react";

export default function CopyPasteButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function copyContent() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setError("");
    } catch {
      setCopied(false);
      setError("Could not copy the text. Select it and copy it instead.");
    }
  }

  return (
    <>
      <button onClick={copyContent} type="button">{copied ? "Copied ✓" : "Copy text"}</button>
      {error && <span className="copy-error" role="alert">{error}</span>}
    </>
  );
}
