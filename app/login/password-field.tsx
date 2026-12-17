"use client";
import { useState } from "react";

export function PasswordField({
  label = "Password",
  autoComplete = "current-password",
  minLength,
}: {
  label?: string;
  autoComplete?: string;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  return (
    <label>
      {label}
      <span style={{ position: "relative", display: "block" }}>
        <input
          type={show ? "text" : "password"}
          name="password"
          autoComplete={autoComplete}
          minLength={minLength}
          required
          style={{ paddingRight: "2.8rem" }}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          style={{
            position: "absolute",
            top: "50%",
            right: "0.6rem",
            transform: "translateY(-50%)",
            display: "grid",
            placeItems: "center",
            width: "2rem",
            height: "2rem",
            padding: 0,
            border: "none",
            background: "transparent",
            cursor: "pointer",
            color: "var(--muted, #8a8a99)",
          }}
        >
          {show ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </span>
    </label>
  );
}
