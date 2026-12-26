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
      <section className="hero-mesh hero-split" style={{ minHeight: "clamp(460px, 62vh, 600px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <div className="wrap">
          <div className="hero-split-grid">
            <div className="hero-inner" style={{ maxWidth: "none" }}>
              <Reveal>
                <p className="hero-eyebrow">How it works</p>
              </Reveal>
              <TextReveal as="h1" text="One platform. Two sides of the hire." />
            </div>
            <Reveal delay={0.2}>
              <div className="hs-meta">
                <div className="hm"><b>Candidates</b><span>profile → offer</span></div>
                <div className="hm"><b>Employers</b><span>post → place</span></div>
                <div className="hm"><b>One</b><span>shared workspace</span></div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="media-split" style={{ alignItems: "start" }}>
          <Reveal>
            <div className="editorial">
              <span className="hp-index" style={{ WebkitTextStroke: "1px var(--gold)", fontSize: "3.4rem" }}>01</span>
              <h2 style={{ fontSize: "clamp(1.6rem,3vw,2.4rem)", marginTop: "0.6rem" }}>For candidates</h2>
              <ul className="check-list" style={{ marginTop: "1.4rem" }}>
                {CANDIDATE.map((s) => (
                  <li key={s}>
                    <Check width={20} height={20} />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <Link className="button" href="/signup" style={{ marginTop: "1.8rem" }} data-cursor>
                Create your profile <Arrow />
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.12}>
            <div className="editorial">
              <span className="hp-index" style={{ WebkitTextStroke: "1px var(--gold)", fontSize: "3.4rem" }}>02</span>
              <h2 style={{ fontSize: "clamp(1.6rem,3vw,2.4rem)", marginTop: "0.6rem" }}>For employers &amp; agencies</h2>
              <ul className="check-list" style={{ marginTop: "1.4rem" }}>
                {EMPLOYER.map((s) => (
                  <li key={s}>
                    <Check width={20} height={20} />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <Link className="button ghost" href="/employers" style={{ marginTop: "1.8rem" }} data-cursor>
                Hire with us <Arrow />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
