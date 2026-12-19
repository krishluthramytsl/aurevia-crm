"use client";

import { useEffect, useState } from "react";

// PECR / DPDP cookie consent. Non-essential categories default OFF.
// Choice is stored in localStorage with a timestamp so marketing opt-in is auditable.
type Consent = {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  ts: string;
};

const KEY = "cookie-consent";

function save(analytics: boolean, marketing: boolean) {
  const value: Consent = {
    essential: true,
    analytics,
    marketing,
    ts: new Date().toISOString(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    /* storage unavailable: treat as essential-only for this visit */
  }
}

export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  if (!open) return null;

  function accept(all: boolean) {
    save(all ? true : analytics, all ? true : marketing);
    setOpen(false);
  }

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie choices" aria-live="polite">
      <div className="cookie-inner">
        <div className="cookie-copy">
          <strong>Your privacy</strong>
          <p>
            We use essential cookies to run this site. With your consent we also use analytics and
            marketing cookies. You can change this anytime. Essential cookies are always on.
          </p>
        </div>

        {custom && (
          <div className="cookie-options">
            <label className="cookie-row">
              <input type="checkbox" checked readOnly disabled />
              <span>Essential <em>(always on)</em></span>
            </label>
            <label className="cookie-row">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
              />
              <span>Analytics</span>
            </label>
            <label className="cookie-row">
              <input
                type="checkbox"
                checked={marketing}
                onChange={(e) => setMarketing(e.target.checked)}
              />
              <span>Marketing</span>
            </label>
          </div>
        )}

        <div className="cookie-actions">
          {custom ? (
            <button type="button" className="btn-primary" onClick={() => accept(false)}>
              Save choices
            </button>
          ) : (
            <>
              <button type="button" className="btn-ghost" onClick={() => accept(false)}>
                Essential only
              </button>
              <button type="button" className="btn-ghost" onClick={() => setCustom(true)}>
                Customise
              </button>
              <button type="button" className="btn-primary" onClick={() => accept(true)}>
                Accept all
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
