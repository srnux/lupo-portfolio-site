import { useEffect, useRef, useState } from "react";
import { shareLink } from "../share";

type Props = {
  /** Public share link (the work's preview page). */
  url: string;
  title: string;
  label: string;
  copiedLabel: string;
  /** Accessible name of the fallback field holding the link. */
  copyLabel: string;
};

const COPIED_MS = 2000;

/**
 * Shares a work's link: native share sheet, else clipboard ("Link copied"),
 * else a pre-selected field with the link to copy by hand.
 * Remount it (key) per work so its state resets.
 */
export function ShareButton({ url, title, label, copiedLabel, copyLabel }: Props) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const linkField = useRef<HTMLInputElement>(null);

  // Focus and select the link once, when the field appears; select() focuses
  // too, and unlike autoFocus/onFocus it works when the window lacks focus.
  useEffect(() => {
    if (manual) linkField.current?.select();
  }, [manual]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const onShare = async () => {
    const outcome = await shareLink(url, title);
    if (outcome === "copied") setCopied(true);
    else if (outcome === "manual") setManual(true);
  };

  return (
    <>
      <button type="button" className="lightbox__share" onClick={onShare} aria-live="polite">
        {copied ? copiedLabel : label}
      </button>
      {manual && (
        <input
          className="lightbox__link"
          type="text"
          readOnly
          value={url}
          aria-label={copyLabel}
          ref={linkField}
          onClick={(e) => e.currentTarget.select()}
        />
      )}
    </>
  );
}
