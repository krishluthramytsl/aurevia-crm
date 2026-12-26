import Link from "next/link";
import { HorizontalScroll, Kinetic } from "@/components/fx";
import { Reveal, Magnetic } from "@/components/motion";
import { Arrow, Check } from "@/components/icons";
import { fallbackServices } from "@/lib/site";

export const metadata = { title: "Services" };

const promises = [
  "A working session to map your target roles and timeline",
  "A clear scope with milestones you approve before any work begins",
  "Hands-on delivery with a dedicated advisor",
  "Progress and next actions tracked in your candidate portal",
];

export default function Services() {
  return (
    <main>
      <section className="hero-mesh">
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "18%", right: "12%", zIndex: 0, "--sb-size": "200px" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">Career services</p>
            </Reveal>
            <Kinetic as="h1" text="The right support, matched to your goal" />
            <Reveal delay={0.3}>
              <p className="lead">
                A focused set of engagements that move you from where you are to the
                U.S. tech role you want. Choose one, or let an advisor recommend a path.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <HorizontalScroll
        heightVh={500}
        head={
          <div className="editorial">
            <p className="eyebrow">What we offer</p>
            <h2 style={{ maxWidth: "12ch" }}>Explore our services</h2>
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

      <section className="wrap section editorial">
        <Reveal>
          <p className="eyebrow">Every engagement</p>
        </Reveal>
        <Kinetic as="h2" text="What you can expect" />
        <div className="line-list">
          {promises.map((p, i) => (
            <Reveal key={p} delay={i * 0.05}>
              <div className="line-row" data-cursor>
                <span className="lr-n">{String(i + 1).padStart(2, "0")}</span>
                <div className="lr-h" style={{ display: "flex", gap: "0.7rem", alignItems: "center" }}>
                  <Check width={22} height={22} /> {p}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="band-navy" style={{ position: "relative", overflow: "hidden" }}>
        <span className="mesh" aria-hidden />
        <div className="wrap cta-inner">
          <div className="editorial">
            <Kinetic as="h2" text="Not sure which fits?" />
            <p style={{ color: "#cfe6db" }}>Tell us your goals and we&apos;ll recommend the right path.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact" data-cursor>
              Talk to an advisor <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
