import { catalog } from "@/lib/catalog";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  Reveal,
  TextReveal,
  Magnetic,
  Parallax,
} from "@/components/motion";
import { Kinetic } from "@/components/fx";
import {
  Arrow,
  Check,
  Spark,
  Book,
  Users,
  Briefcase,
  Shield,
  Target,
  Grid,
  Chart,
} from "@/components/icons";
import { images, serviceDetails } from "@/lib/site";
import type { SVGProps } from "react";

type Props = { params: Promise<{ slug: string }> };

const iconMap: Record<string, (p: SVGProps<SVGSVGElement>) => React.ReactElement> = {
  spark: Spark,
  book: Book,
  users: Users,
  briefcase: Briefcase,
  shield: Shield,
  target: Target,
  grid: Grid,
  chart: Chart,
};

async function service(params: Props["params"]) {
  const { slug } = await params;
  const item = (await catalog()).find((row) => row.slug === slug);
  if (!item) notFound();
  return item;
}

export async function generateMetadata({ params }: Props) {
  const row = await service(params);
  return { title: row.title, description: row.summary };
}

export default async function Detail({ params }: Props) {
  const row = await service(params);
  const all = await catalog();
  const others = all.filter((s) => s.slug !== row.slug).slice(0, 3);
  const d = serviceDetails[row.slug];
  const Icon = (d && iconMap[d.icon]) || Spark;
  const heroImg = d?.image ?? images.heroServices;

  return (
    <main>
      {/* Immersive hero with parallax photo */}
      <section className="svc-hero">
        <Parallax distance={70} className="hero-bg">
          <img
            src={heroImg}
            alt=""
            aria-hidden
            style={{ width: "100%", height: "120%", objectFit: "cover" }}
          />
        </Parallax>
        <div className="wrap">
          <div className="svc-hero-inner">
            <Reveal>
              <Link className="crumb" href="/services">
                ← All services
              </Link>
            </Reveal>
            <Reveal delay={0.05}>
              <span className="svc-badge">
                <Icon width={26} height={26} />
              </span>
            </Reveal>
            <Kinetic as="h1" text={row.title} />
            {d?.tagline && (
              <Reveal delay={0.25}>
                <p className="lead" style={{ fontWeight: 600, color: "#fff" }}>
                  {d.tagline}
                </p>
              </Reveal>
            )}
            <Reveal delay={0.32}>
              <p className="lead">{row.summary}</p>
            </Reveal>
            {d?.chips && (
              <Reveal delay={0.42}>
                <div className="svc-hero-meta">
                  {d.chips.map((c) => (
                    <span className="svc-chip" key={c}>
                      <Check width={15} height={15} />
                      {c}
                    </span>
                  ))}
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </section>

      {/* Body: content + sticky request card */}
      <section className="wrap section">
        <div className="svc-body">
          <div>
            <Reveal>
              <p className="eyebrow">Overview</p>
            </Reveal>
            <Reveal delay={0.08}>
              <p style={{ fontSize: "1.15rem", color: "var(--ink)" }}>
                {row.description}
              </p>
            </Reveal>

            {d?.forWhom && (
              <Reveal delay={0.12}>
                <div
                  className="contact-card"
                  style={{ marginTop: "1.6rem", borderLeft: "3px solid var(--gold-deep)" }}
                >
                  <p className="eyebrow" style={{ margin: 0 }}>
                    Who it&apos;s for
                  </p>
                  <p style={{ margin: "0.6rem 0 0", color: "var(--ink)" }}>
                    {d.forWhom}
                  </p>
                </div>
              </Reveal>
            )}

            {/* Deliverables */}
            {d?.deliverables && (
              <>
                <Reveal delay={0.1}>
                  <h3 style={{ marginTop: "2.6rem" }}>What you get</h3>
                </Reveal>
                <div className="line-list" style={{ marginTop: "1.2rem" }}>
                  {d.deliverables.map((item, i) => (
                    <Reveal key={item.title} delay={i * 0.05}>
                      <div className="line-row" data-cursor>
                        <span className="lr-n">0{i + 1}</span>
                        <div>
                          <div className="lr-h" style={{ fontSize: "clamp(1.1rem,2vw,1.5rem)" }}>{item.title}</div>
                          <p className="lr-p">{item.body}</p>
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </>
            )}

            {/* Process timeline */}
            {d?.steps && (
              <>
                <Reveal delay={0.1}>
                  <h3 style={{ marginTop: "2.8rem" }}>How it works</h3>
                </Reveal>
                <ol className="timeline">
                  {d.steps.map((s, i) => (
                    <Reveal as="li" key={s.title} delay={i * 0.08}>
                      <h4>{s.title}</h4>
                      <p>{s.body}</p>
                    </Reveal>
                  ))}
                </ol>
              </>
            )}

            {/* FAQ */}
            {d?.faqs && (
              <>
                <Reveal delay={0.1}>
                  <h3 style={{ marginTop: "2.8rem" }}>Good to know</h3>
                </Reveal>
                <div style={{ marginTop: "1.4rem" }}>
                  {d.faqs.map((f, i) => (
                    <Reveal key={f.q} delay={i * 0.06}>
                      <details className="faq-item" data-cursor>
                        <summary>{f.q}</summary>
                        <p>{f.a}</p>
                      </details>
                    </Reveal>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Sticky aside */}
          <aside className="svc-aside">
            <Reveal delay={0.1}>
              <div className="svc-card-cta shine">
                <p className="eyebrow" style={{ margin: 0 }}>
                  Get started
                </p>
                <h3>Request this service</h3>
                <p style={{ fontSize: "0.93rem" }}>
                  We&apos;ll follow up within about 48 hours to scope the work —
                  no obligation.
                </p>
                <Magnetic>
                  <Link
                    className="button"
                    href={"/signup?service=" + encodeURIComponent(row.slug)}
                  >
                    Create account &amp; apply <Arrow />
                  </Link>
                </Magnetic>
                <Link
                  className="text-link"
                  href={"/contact?service=" + encodeURIComponent(row.slug)}
                  style={{ marginTop: "0.9rem", display: "inline-flex" }}
                >
                  Or request a consultation <Arrow />
                </Link>
              </div>
            </Reveal>

            {d?.outcomes && (
              <Reveal delay={0.16}>
                <div className="svc-mini-stats">
                  {d.outcomes.map((o) => (
                    <div className="m" key={o.label}>
                      <b>{o.value}</b>
                      <span>{o.label}</span>
                    </div>
                  ))}
                </div>
              </Reveal>
            )}
          </aside>
        </div>
      </section>

      {/* Related services */}
      {others.length > 0 && (
        <section className="band">
          <div className="wrap section">
            <div className="section-head">
              <Reveal>
                <p className="eyebrow">Keep exploring</p>
              </Reveal>
              <TextReveal as="h2" text="Other services" />
            </div>
            <div className="line-list" style={{ marginTop: "1.4rem" }}>
              {others.map((s, i) => (
                <Reveal key={s.slug} delay={i * 0.06}>
                  <Link className="line-row" href={"/services/" + s.slug} data-cursor style={{ textDecoration: "none" }}>
                    <span className="lr-n">↳</span>
                    <div>
                      <div className="lr-h" style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "center" }}>
                        {s.title} <Arrow />
                      </div>
                      <p className="lr-p">{s.summary}</p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
