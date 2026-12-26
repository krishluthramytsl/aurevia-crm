import Link from "next/link";
import { Suspense } from "react";
import { ServiceList } from "@/components/service-list";
import { InquiryForm } from "@/components/inquiry-form";
import {
  Reveal,
  TextReveal,
  Magnetic,
  CountUp,
  Float,
  TiltCard,
} from "@/components/motion";
import {
  Arrow,
  Mail,
  Phone,
  Pin,
  Users,
  Briefcase,
  Target,
  Growth,
  Gauge,
  Spark,
  Chart,
  Quote,
  Star,
} from "@/components/icons";
import { catalog } from "@/lib/catalog";
import {
  site,
  stats,
  process,
  focusAreas,
  placements,
  testimonials,
} from "@/lib/site";

const focusIcons = { growth: Growth, gauge: Gauge, spark: Spark, chart: Chart };

const highlights = [
  {
    Icon: Users,
    title: "Career services",
    body: "Résumé and LinkedIn rewrites, technical training, and mock interviews that get you recruiter-ready for U.S. tech roles.",
    href: "/services",
  },
  {
    Icon: Briefcase,
    title: "Staffing & placement",
    body: "We match and place technology talent into live openings across our employer network — not another job board.",
    href: "/services/staffing-placement",
  },
  {
    Icon: Target,
    title: "For employers",
    body: "Vetted candidates on contract, contract-to-hire, or direct placement — your team meets only qualified finalists.",
    href: "/employers",
  },
];

const marqueeItems = [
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

export default async function Home() {
  const services = await catalog();
  return (
    <main>
      {/* Hero — mesh + 3D glass crystal */}
      <section className="hero-mesh">
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "16%", right: "28%", "--sb-size": "260px" } as React.CSSProperties}
        />
        <span
          className="starburst"
          aria-hidden
          style={{ bottom: "18%", left: "6%", "--sb-size": "120px", "--sb-op": "0.5" } as React.CSSProperties}
        />
        <div className="hero-visual" aria-hidden>
          <Float amplitude={16} duration={7}>
            <div className="glass-crystal" style={{ "--gc-size": "440px" } as React.CSSProperties}>
              <div className="gc-spin">
                <span className="bar" />
                <span className="bar" />
                <span className="bar" />
                <span className="bar" />
                <span className="bar" />
                <span className="bar" />
              </div>
            </div>
          </Float>
        </div>
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">US Staffing &amp; AI Tech Career Consulting</p>
            </Reveal>
            <TextReveal as="h1" text={site.tagline} />
            <Reveal delay={0.3}>
              <p className="lead">
                {site.intro} We pair recruiter-led staffing with hands-on career
                support, so technology talent and U.S. employers meet faster.
              </p>
            </Reveal>
            <Reveal delay={0.45}>
              <div className="hero-actions">
                <Magnetic>
                  <Link className="button lg" href="/contact">
                    Start your service <Arrow />
                  </Link>
                </Magnetic>
                <Link className="button ghost lg" href="/services">
                  Explore services
                </Link>
              </div>
            </Reveal>
            <Reveal delay={0.6}>
              <div className="hero-stats">
                {stats.slice(0, 3).map((s) => (
                  <div className="hs" key={s.label}>
                    <b>
                      {s.value}
                      {s.suffix}
                    </b>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Overlapping feature cards */}
      <div className="feature-cards">
        <div className="wrap">
          <div className="feature-grid">
            {highlights.map((h, i) => (
              <Reveal key={h.title} delay={i * 0.1}>
                <TiltCard className="feature-card tilt shine" max={7}>
                  <span className="ic">
                    <h.Icon width={24} height={24} />
                  </span>
                  <h3>{h.title}</h3>
                  <p>{h.body}</p>
                  <Link className="text-link" href={h.href}>
                    Learn more <Arrow />
                  </Link>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </div>

      {/* Trusted / capability strip */}
      <div className="marquee" aria-hidden>
        <div className="track">
          {[0, 1].map((k) => (
            <span key={k}>
              {marqueeItems.map((t) => (
                <span key={t}>
                  {t}
                  <span className="dot">•</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* Our focus */}
      <section className="band">
        <div className="wrap section">
          <div className="section-head center">
            <Reveal>
              <p className="eyebrow center">Our focus</p>
            </Reveal>
            <TextReveal as="h2" text="Built around outcomes, not activity" />
            <Reveal delay={0.2}>
              <p className="lead">
                Four principles shape every candidate plan and every search we run
                for an employer.
              </p>
            </Reveal>
          </div>
          <div className="focus-grid">
            {focusAreas.map((f, i) => {
              const Icon = focusIcons[f.icon as keyof typeof focusIcons];
              return (
                <Reveal key={f.title} delay={i * 0.08}>
                  <article className="focus-item">
                    <span className="ic">
                      <Icon width={24} height={24} />
                    </span>
                    <h3>{f.title}</h3>
                    <p>{f.body}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="wrap section">
        <div className="section-head">
          <Reveal>
            <p className="eyebrow">What we do</p>
          </Reveal>
          <TextReveal as="h2" text="Services that move careers forward" />
          <Reveal delay={0.2}>
            <p>
              Focused engagements that take you from where you are to the U.S. tech
              role you want. Pick one, or let us help you choose.
            </p>
          </Reveal>
        </div>
        <div style={{ marginTop: "2.6rem" }}>
          <Suspense fallback={<p>Loading services…</p>}>
            <ServiceList numbered />
          </Suspense>
        </div>
      </section>

      {/* Outcomes — numbered results band (editorial) */}
      <section className="band-navy" style={{ position: "relative", overflow: "hidden" }}>
        <span className="mesh" aria-hidden style={{ opacity: 0.6 }} />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "12%", right: "8%", "--sb-size": "180px", "--sb-op": "0.6" } as React.CSSProperties}
        />
        <div className="wrap section">
          <div className="section-head">
            <Reveal>
              <p className="eyebrow">Result for candidates</p>
            </Reveal>
            <TextReveal as="h2" text="What you walk away with" />
          </div>
          <div className="results-grid">
            {outcomes.map((o, i) => (
              <Reveal key={o.title} delay={i * 0.07}>
                <article className="result">
                  <span className="rn">{String(i + 1).padStart(2, "0")}</span>
                  <h4>{o.title}</h4>
                  <p>{o.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Recent placements — dark showcase */}
      <section className="band-navy">
        <div className="wrap section">
          <div className="section-head">
            <Reveal>
              <p className="eyebrow">Recent placements</p>
            </Reveal>
            <TextReveal as="h2" text="Talent, matched to real openings" />
            <Reveal delay={0.2}>
              <p>
                A snapshot of recent technology placements across our U.S. employer
                network. Details are anonymized to protect candidate privacy.
              </p>
            </Reveal>
          </div>
          <div className="photo-grid">
            {placements.map((p, i) => (
              <Reveal key={p.role} delay={i * 0.1}>
                <article className="photo-card">
                  <img src={p.image} alt="" aria-hidden />
                  <div className="pc-body">
                    <span className="pc-tag">{p.tag}</span>
                    <h3>{p.role}</h3>
                    <p>{p.detail}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
          <div className="stats" style={{ marginTop: "3rem" }}>
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08}>
                <div className="stat">
                  <div className="value">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </div>
                  <div className="label">{s.label}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="wrap section">
        <div className="section-head">
          <Reveal>
            <p className="eyebrow">What people say</p>
          </Reveal>
          <TextReveal as="h2" text="Trusted by candidates and hiring teams" />
        </div>
        <div className="quote-grid">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08}>
              <figure className="quote">
                <Quote className="q-mark" width={30} height={30} />
                <span className="stars" aria-label="5 out of 5">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <Star key={n} width={14} height={14} />
                  ))}
                </span>
                <blockquote>{t.quote}</blockquote>
                <figcaption className="who">
                  <span className="av">{t.initials}</span>
                  <span>
                    <b>{t.name}</b>
                    <span>{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Process */}
      <section className="band">
        <div className="wrap section">
          <div className="section-head">
            <Reveal>
              <p className="eyebrow">How it works</p>
            </Reveal>
            <TextReveal as="h2" text="From first call to signed offer" />
          </div>
          <ol className="steps">
            {process.map((step, i) => (
              <Reveal as="li" key={step.no} delay={i * 0.08}>
                <span className="no">{step.no}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA + inquiry form */}
      <section className="wrap section" id="start">
        <div className="split">
          <div>
            <Reveal>
              <p className="eyebrow">Get started</p>
            </Reveal>
            <TextReveal as="h2" text="Ready to become our next success story?" />
            <Reveal delay={0.2}>
              <p className="lead">
                Tell us your goals and we&apos;ll come back within about 48 hours
                with the right next step.
              </p>
            </Reveal>
            <Reveal delay={0.3}>
              <div className="contact-card" style={{ marginTop: "1.6rem" }}>
                <div className="row">
                  <Mail className="text-gold" />
                  <div>
                    <div className="k">Email</div>
                    <a className="v" href={`mailto:${site.email}`}>
                      {site.email}
                    </a>
                  </div>
                </div>
                <div className="row">
                  <Phone className="text-gold" />
                  <div>
                    <div className="k">Phone</div>
                    <a className="v" href={`tel:${site.phoneHref}`}>
                      {site.phone}
                    </a>
                  </div>
                </div>
                <div className="row">
                  <Pin className="text-gold" />
                  <div>
                    <div className="k">Location</div>
                    <span className="v">{site.location}</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <div className="contact-card">
              <InquiryForm services={services} compact />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Ghost wordmark flourish */}
      <div className="wrap" style={{ overflow: "hidden", paddingBottom: "1rem" }} aria-hidden>
        <span className="ghost-word">{site.name}</span>
      </div>
    </main>
  );
}
