import Link from "next/link";
import { Kinetic } from "@/components/fx";
import { Reveal } from "@/components/motion";

export const metadata = {
  title: "Candidate Charter",
  description:
    "Aurevia never charges candidates. Our commitments on fees, data, and fair treatment for every jobseeker in India.",
};

const PROMISES: { title: string; body: string }[] = [
  {
    title: "We never charge candidates",
    body: "No registration fee, security deposit, training fee, or processing charge — ever. Our fees are paid by employers and client companies only. Any listing that asks you for money is fraudulent; report it to us.",
  },
  {
    title: "Your data is yours",
    body: "You can export or delete your data at any time from your portal. We follow the Digital Personal Data Protection Act, 2023, and store only what a hiring process needs.",
  },
  {
    title: "No raw Aadhaar storage",
    body: "If identity verification is required, we validate and keep only a masked reference (last four digits). We never store your full Aadhaar number.",
  },
  {
    title: "Transparent job listings",
    body: "Job posts are screened for scam patterns and moderated. Pay ranges, employer names, and roles are shown as given by the employer.",
  },
  {
    title: "Fair, non-discriminatory process",
    body: "Blind-review tools let recruiters assess you on skills and experience, not personal identity. You are judged on fit for the role.",
  },
  {
    title: "You control contact",
    body: "We keep hiring conversations on-platform. A recruiter pushing you to WhatsApp or Telegram to pay or share documents is a red flag.",
  },
];

export default function CandidateCharter() {
  return (
    <main>
      <section className="hero-mesh" style={{ minHeight: "clamp(440px, 60vh, 580px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "20%", right: "13%", zIndex: 0, "--sb-size": "190px" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">Candidate Charter</p>
            </Reveal>
            <Kinetic as="h1" text="You never pay to get hired" />
            <Reveal delay={0.3}>
              <p className="lead">
                Our promises to every candidate on Aurevia. If anyone breaks them in our name, tell us.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section editorial">
        <div className="line-list" style={{ marginTop: 0 }}>
          {PROMISES.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.05}>
              <div className="line-row" data-cursor>
                <span className="lr-n">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="lr-h">{p.title}</div>
                  <p className="lr-p">{p.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <p style={{ marginTop: "2rem" }}>
            Spotted a listing that asks for money or breaks this charter?{" "}
            <Link className="text-link" href="/contact">
              Report it to us
            </Link>
            .
          </p>
        </Reveal>
      </section>
    </main>
  );
}
