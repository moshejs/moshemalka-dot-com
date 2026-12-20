import React, { useEffect, useRef, useState } from "react";

export const SITE_URL = "https://moshemalka.com";
export const EMAIL = "hello@moshemalka.com";
export const LINKEDIN = "https://www.linkedin.com/in/moshenyc/";
export const GITHUB = "https://github.com/moshejs";
export const NPM_PROFILE = "https://www.npmjs.com/~moshejs";
export const STACK_OVERFLOW = "https://stackoverflow.com/users/7381252/moshe";
export const STUDIO = "https://www.quentin.software/";
export const SHEVIRAH = "https://kelipot.quentin.software/";
// "The Name Moshe", a standalone page on its own subdomain (public/name/).
export const NAME_PAGE = "https://name.moshemalka.com/";
// The studio's one display name; see the note in pages/index.tsx.
export const STUDIO_NAME = "Quentin.Code";

/* ── Icons: authored, one 1.5 stroke ───────────────────────────────── */

export const Icon = {
  copy: (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false">
      <rect x="6.5" y="6.5" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M13.5 3.5h-8a2 2 0 0 0-2 2v8" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  arrow: (
    <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" focusable="false" className="c-arrow">
      <path d="M6 14L14 6M8 6h6v6" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  back: (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M12 5l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  ),
  chevron: (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false" className="c-chevron">
      <path d="M6 8l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
};

/* ── Copy-to-clipboard with a confirmed state ──────────────────────── */

export function CopyButton({
  text,
  label,
  srDone,
  className,
}: {
  text: string;
  label: React.ReactNode;
  srDone: string;
  className: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" className={className} onClick={copy} data-copied={copied}>
      {copied ? Icon.check : Icon.copy}
      <span>{copied ? "Copied" : label}</span>
      <span className="c-sr" aria-live="polite">
        {copied ? srDone : ""}
      </span>
    </button>
  );
}
