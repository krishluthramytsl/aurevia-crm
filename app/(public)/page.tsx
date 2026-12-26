import Link from "next/link";
import { Suspense } from "react";
import { InquiryForm } from "@/components/inquiry-form";
import { HomeHero } from "@/components/home-hero";
import { VelocityMarquee, HorizontalScroll, ParallaxY, Kinetic } from "@/components/fx";
import { Reveal, CountUp, Magnetic, Float } from "@/components/motion";
import { Arrow, Check, Mail, Phone, Pin } from "@/components/icons";
import { catalog } from "@/lib/catalog";
import { site, stats, process, fallbackServices, testimonials } from "@/lib/site";

const disciplines = [
  "Software Engineering",
  "Data & AI",
  "Cloud & DevOps",
  "Product & Design",
  "Cybersecurity",
  "Visa Sponsorship",
];

const outcomes = [
  { title: "A profile recruiters actually open", body: "Résumé and LinkedIn rebuilt for ATS and the six-second scan." },
  { title: "Real interview reps, not theory", body: "Mock coding, system design and behavioral rounds with candid feedback." },
  { title: "Access to live openings", body: "Matched and advocated for across our U.S. employer network." },
  { title: "Clarity on sponsorship", body: "Targeting and timelines for OPT, CPT and H-1B — guidance, not legalese." },
  { title: "A stronger final offer", body: "Negotiation frameworks that capture the full value of your next move." },
];

const promise = [
  "A working session to map your target roles and timeline",
  "A clear scope with milestones you approve first",
  "Hands-on delivery with a dedicated advisor",
  "Progress tracked in your private candidate portal",
];

export default async function Home() {
  const services = await catalog();
  return (
    <main>
      {/* 1 — Cinematic pinned hero (WebGL + scroll-scrubbed 3D crystal) */}
      <HomeHero
        eyebrow="US Staffing & AI Tech Career Consulting"
        title={site.tagline}
        sub={site.intro}
        statement="Talent and opportunity, matched faster."
      />

      {/* 2 — Kinetic velocity marquee */}
      <VelocityMarquee items={disciplines} />

      {/* 2b — Unified role chooser (two-sided entry: candidate / employer / agency) */}
      <section className="wrap section" aria-label="Choose your path">
        <div className="doors">
          {[
            { n: "01", k: "I'm looking for a job", d: "Browse live U.S. roles and get matched and coached to the offer.", href: "/jobs", cta: "Find a job" },
            { n: "02", k: "I'm hiring", d: "Source vetted technology talent — contract, contract-to-hire or direct.", href: "/employers", cta: "Hire talent" },
            { n: "03", k: "I run an agency", d: "Run your whole desk — bench sales, submissions and placements in one place.", href: "/for-agencies", cta: "For agencies" },
          ].map((o, i) => (
            <Reveal key={o.n} delay={i * 0.08}>
              <Link href={o.href} className="door" data-cursor>
                <span className="door-n">{o.n}</span>
                <h3>{o.k}</h3>
                <p>{o.d}</p>
                <span className="door-cta">{o.cta} <Arrow /></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3 — Horizontal-scroll services showcase (full-bleed panels) */}
      <HorizontalScroll
        heightVh={500}
        head={
          <div className="editorial">
            <p className="eyebrow">What we do</p>
            <h2 style={{ maxWidth: "14ch" }}>Services that move careers</h2>
          </div>
        }
      >
        {fallbackServices.map((s, i) => (
          <article className="hpanel" key={s.slug}>
            <span className="hp-glow" aria-hidden />
            <span className="hp-index">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <h3>{s.title}</h3>
              <p style={{ marginTop: "0.8rem" }}>{s.summary}</p>
            </div>
            <Link className="text-link" href={`/services/${s.slug}`} data-cursor>
              Explore <Arrow />
            </Link>
          </article>
        ))}
      </HorizontalScroll>

      {/* 4 — Outcomes, editorial line list (no cards) */}
      <section className="wrap section editorial">
        <Reveal>
          <p className="eyebrow">Result for candidates</p>
        </Reveal>
        <Kinetic as="h2" text="What you walk away with" />
        <div className="line-list">
          {outcomes.map((o, i) => (
            <Reveal key={o.title} delay={i * 0.05}>
              <div className="line-row" data-cursor>
                <span className="lr-n">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="lr-h">{o.title}</div>
                  <p className="lr-p">{o.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5 — KPI scroll counters (no boxes) */}
      <section className="band-navy" style={{ position: "relative", overflow: "hidden" }}>
        <span className="mesh" aria-hidden style={{ opacity: 0.55 }} />
        <div className="wrap section">
          <div className="kpi-row">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08}>
                <div className="kpi">
                  <div className="kpi-v">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </div>
                  <div className="kpi-l">{s.label}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6 — Approach, editorial split with parallax glass visual */}
      <section className="wrap section">
        <div className="media-split">
          <div className="editorial">
            <Reveal>
              <p className="eyebrow">How it works</p>
            </Reveal>
            <Kinetic as="h2" text="From first call to signed offer" />
            <ul className="check-list" style={{ marginTop: "1.8rem" }}>
              {promise.map((p, i) => (
                <Reveal as="li" key={p} delay={i * 0.06}>
                  <Check width={20} height={20} />
                  <span>{p}</span>
                </Reveal>
              ))}
            </ul>
            <div style={{ marginTop: "2rem" }}>
              <Magnetic>
                <Link className="button lg" href="/how-it-works" data-cursor>
                  See the full process <Arrow />
                </Link>
              </Magnetic>
            </div>
          </div>
          <ParallaxY distance={70} style={{ display: "grid", placeItems: "center", minHeight: 380 }}>
            <Float amplitude={14} duration={7}>
              <div className="glass-crystal" style={{ "--gc-size": "300px" } as React.CSSProperties}>
                <div className="gc-spin">
                  <span className="bar" /><span className="bar" /><span className="bar" />
                  <span className="bar" /><span className="bar" /><span className="bar" />
                </div>
              </div>
            </Float>
            <span
              className="starburst"
              aria-hidden
              style={{ top: "6%", right: "12%", zIndex: 0, "--sb-size": "150px" } as React.CSSProperties}
            />
          </ParallaxY>
        </div>
      </section>

      {/* 7 — Editorial testimonials (no cards) */}
      <section className="band">
        <div className="wrap section editorial">
          <Reveal>
            <p className="eyebrow">What people say</p>
          </Reveal>
          <div className="line-list" style={{ marginTop: "2rem" }}>
            {testimonials.map((t, i) => (
              <Reveal key={t.name} delay={i * 0.06}>
                <figure className="line-row" style={{ gridTemplateColumns: "1fr", margin: 0 }}>
                  <blockquote
                    style={{
                      fontSize: "clamp(1.3rem, 2.6vw, 2.1rem)",
                      fontWeight: 500,
                      letterSpacing: "-0.015em",
                      color: "var(--ink)",
                      lineHeight: 1.35,
                      margin: 0,
                      maxWidth: "26ch",
                    }}
                  >
                    <span className="text-gold">“</span>
                    {t.quote}
                  </blockquote>
                  <figcaption style={{ marginTop: "1rem", color: "var(--muted-2)", fontSize: "0.92rem" }}>
                    <b style={{ color: "var(--ink)" }}>{t.name}</b> — {t.role}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8 — CTA + inquiry, full-bleed with ghost wordmark */}
      <section className="band-navy" style={{ position: "relative", overflow: "hidden" }} id="start">
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <div className="wrap section">
          <div className="split">
            <div className="editorial">
              <Reveal>
                <p className="eyebrow">Get started</p>
              </Reveal>
              <Kinetic as="h2" text="Become our next success story" />
              <Reveal delay={0.2}>
                <p className="lead" style={{ color: "#cfe6db" }}>
                  Tell us your goals and we&apos;ll come back within about 48 hours with the
                  right next step.
                </p>
              </Reveal>
              <Reveal delay={0.3}>
                <div style={{ display: "grid", gap: "0.9rem", marginTop: "1.8rem" }}>
                  <a className="text-link" href={`mailto:${site.email}`} data-cursor>
                    <Mail width={18} height={18} /> {site.email}
                  </a>
                  <a className="text-link" href={`tel:${site.phoneHref}`} data-cursor>
                    <Phone width={18} height={18} /> {site.phone}
                  </a>
                  <span className="text-link" style={{ color: "#cfe6db" }}>
                    <Pin width={18} height={18} /> {site.location}
                  </span>
                </div>
              </Reveal>
            </div>
            <Reveal delay={0.2}>
              <div className="glass" style={{ padding: "2rem", borderRadius: "var(--radius)" }}>
                <Suspense fallback={<p>Loading…</p>}>
                  <InquiryForm services={services} compact />
                </Suspense>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ overflow: "hidden", paddingBottom: "1rem" }} aria-hidden>
        <span className="ghost-word">{site.name}</span>
      </div>
    </main>
  );
}
