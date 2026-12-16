import Link from "next/link";
import { catalog } from "@/lib/catalog";
import { Reveal } from "@/components/motion";
import { Arrow } from "@/components/icons";

export async function ServiceList({ numbered = false }: { numbered?: boolean }) {
  const services = await catalog();
  if (!services.length) return <p>The service catalog is currently unavailable.</p>;
  return (
    <div className="grid cols-3">
      {services.map((service, i) => (
        <Reveal key={service.slug} delay={i * 0.08}>
          <article className="card">
            {numbered && <div className="num">{String(i + 1).padStart(2, "0")}</div>}
            <h3>{service.title}</h3>
            <p>{service.summary}</p>
            <Link className="text-link" href={"/services/" + service.slug}>
              Explore service <Arrow />
            </Link>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
