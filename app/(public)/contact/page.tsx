import { catalog } from "@/lib/catalog";
import { InquiryForm } from "@/components/inquiry-form";
import { Kinetic, Spotlight } from "@/components/fx";
import { Reveal, TextReveal } from "@/components/motion";
import { Mail, Phone, Pin } from "@/components/icons";
import { site } from "@/lib/site";

export const metadata = { title: "Contact Us" };

export default async function Contact({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; status?: string }>;
}) {
  const [{ service, status }, services] = await Promise.all([
    searchParams,
    catalog(),
  ]);
  return (
    <main>
      <section className="hero-mesh hero-split" style={{ minHeight: "clamp(460px, 64vh, 620px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <div className="wrap">
          <div className="hero-split-grid">
            <div className="hero-inner" style={{ maxWidth: "none" }}>
              <Reveal>
                <p className="hero-eyebrow">Contact</p>
              </Reveal>
              <Kinetic as="h1" text="Let's start your next move" />
            </div>
            <Reveal delay={0.2}>
              <div className="hs-meta">
                <div className="hm"><b>~48h</b><span>response time</span></div>
                <a className="hm" href={`mailto:${site.email}`} data-cursor><b style={{ fontSize: "1.1rem" }}>{site.email}</b><span>email us</span></a>
                <div className="hm"><b style={{ fontSize: "1.1rem" }}>{site.location}</b><span>based in</span></div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <Spotlight><section className="wrap section">
        {status === "sent" && (
          <div className="notice ok" role="status">
            Your inquiry has been received. We&apos;ll be in touch within 48 hours.
          </div>
        )}
        {status === "error" && (
          <div className="notice err" role="alert">
            We couldn&apos;t save the inquiry. Check your details and try again
            later.
          </div>
        )}
        <div className="split">
          <Reveal>
            <div className="glass" style={{ padding: "2rem", borderRadius: "var(--radius)" }}>
              <p className="eyebrow">Start your service</p>
              <InquiryForm services={services} selected={service} />
            </div>
          </Reveal>
          <Reveal delay={0.2}>
            <div>
              <p className="eyebrow">Talk to us directly</p>
              <TextReveal as="h3" text="We're here to help" />
              <div className="contact-card" style={{ marginTop: "1.2rem" }}>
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
            </div>
          </Reveal>
        </div>
      </section></Spotlight>
    </main>
  );
}
