import Link from "next/link";
import { Reveal, TextReveal } from "@/components/motion";
import { Arrow, Check } from "@/components/icons";

export const metadata = {
  title: "How it works",
  description: "How candidates, employers and agencies use the platform.",
};

const CANDIDATE = [
  "Create a free profile and upload your CV.",
  "Browse and apply to jobs in under a minute.",
  "Track applications, interviews and offers in one place.",
  "Get notified the moment something changes.",
];
const EMPLOYER = [
  "Post a role and define what you need.",
  "Review matched candidates and shortlist.",
  "Schedule interviews and collect scorecards.",
  "Send and manage offers to close.",
];

export default function HowItWorks() {
  return (
    <main>
      <section className="hero-mesh" style={{ minHeight: "clamp(420px, 56vh, 560px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "20%", right: "14%", zIndex: 0, "--sb-size": "170px", "--sb-op": "0.6" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">How it works</p>
            </Reveal>
            <TextReveal as="h1" text="One platform. Two sides of the hire." />
            <Reveal delay={0.3}>
              <p className="lead">
                Built for job seekers and the teams hiring them — from first profile
                to signed offer, in one place.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="grid cols-2">
          <Reveal>
            <article className="card glass">
              <div className="num">01</div>
              <h3>For candidates</h3>
              <ul className="check-list">
                {CANDIDATE.map((s) => (
                  <li key={s}>
                    <Check width={20} height={20} />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <Link className="button" href="/signup" style={{ marginTop: "1.6rem" }}>
                Create your profile <Arrow />
              </Link>
            </article>
          </Reveal>
          <Reveal delay={0.12}>
            <article className="card glass">
              <div className="num">02</div>
              <h3>For employers &amp; agencies</h3>
              <ul className="check-list">
                {EMPLOYER.map((s) => (
                  <li key={s}>
                    <Check width={20} height={20} />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <Link className="button ghost" href="/employers" style={{ marginTop: "1.6rem" }}>
                Hire with us <Arrow />
              </Link>
            </article>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
