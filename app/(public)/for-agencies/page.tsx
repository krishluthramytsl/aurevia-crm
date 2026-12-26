import Link from "next/link";
import { Reveal, TextReveal, Magnetic } from "@/components/motion";
import { Arrow } from "@/components/icons";

export const metadata = {
  title: "For staffing agencies",
  description: "Run your bench sales and recruitment desk on one platform — candidates, clients, submissions and placements in one place.",
};

const FEATURES = [
  { h: "One desk, end to end", p: "Track candidates, clients, job orders, submissions and placements without juggling spreadsheets." },
  { h: "Bench sales built in", p: "Market your bench, log submissions, and watch interview-to-offer conversion per consultant." },
  { h: "Team & roles", p: "Give recruiters, admins and owners the right access with role-based permissions." },
  { h: "Pipeline visibility", p: "See every candidate's stage, every client's open roles, and where deals stall." },
];

const STEPS = [
  { t: "Create your account", b: "Set up your agency and invite your team in minutes." },
  { t: "Add clients & roles", b: "Load your clients and their open job orders." },
  { t: "Submit your bench", b: "Load consultants and start submitting candidates." },
  { t: "Track to close", b: "Follow interviews, offers and placements to the finish." },
];

export default function ForAgencies() {
  return (
    <main>
      <section className="hero-mesh" style={{ minHeight: "clamp(440px, 60vh, 600px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "18%", right: "12%", zIndex: 0, "--sb-size": "190px", "--sb-op": "0.6" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">For staffing agencies</p>
            </Reveal>
            <TextReveal as="h1" text="Run your whole desk in one place" />
            <Reveal delay={0.3}>
              <p className="lead">
                Bench sales, recruitment and placements — candidates, clients and
                submissions tracked together, with the reporting to see what&apos;s working.
              </p>
            </Reveal>
            <Reveal delay={0.45}>
              <div className="hero-actions">
                <Magnetic>
                  <Link className="button lg" href="/signup">
                    Start free <Arrow />
                  </Link>
                </Magnetic>
                <Link className="button ghost lg" href="/contact">
                  Talk to us
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <Reveal>
            <p className="eyebrow">Why agencies choose us</p>
          </Reveal>
          <TextReveal as="h2" text="Everything your desk runs on" />
        </div>
        <div className="focus-grid" style={{ marginTop: "2.6rem" }}>
          {FEATURES.map((f, i) => (
            <Reveal key={f.h} delay={i * 0.08}>
              <article className="focus-item">
                <h3>{f.h}</h3>
                <p>{f.p}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="band">
        <div className="wrap section">
          <div className="section-head">
            <Reveal>
              <p className="eyebrow">How it works</p>
            </Reveal>
            <TextReveal as="h2" text="Live in minutes, not weeks" />
          </div>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.t} delay={i * 0.08}>
                <span className="no">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.t}</h3>
                <p>{s.b}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="cta-band band-navy">
        <div className="wrap cta-inner">
          <div>
            <TextReveal as="h2" text="Ready to move your desk over?" />
            <p>Set up your agency in minutes. No card required to start.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/signup">
              Create your agency account <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
