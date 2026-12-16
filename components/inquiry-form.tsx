import { Button } from "@/components/ui/button";
import type { Service } from "@/lib/site";

// Posts to /api/inquiries (standard form POST → submit_inquiry RPC). No client JS needed.
export function InquiryForm({
  services,
  selected,
  compact = false,
}: {
  services: Service[];
  selected?: string;
  compact?: boolean;
}) {
  return (
    <form className={`form ${compact ? "" : "two"}`} action="/api/inquiries" method="post">
      <label>
        Name
        <input name="name" autoComplete="name" maxLength={120} required placeholder="Jane" />
      </label>
      <label>
        Email
        <input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@email.com" />
      </label>
      <label style={{ gridColumn: compact ? undefined : "1 / -1" }}>
        Service of interest
        <select name="service" defaultValue={services.some((s) => s.slug === selected) ? selected : ""}>
          <option value="">Help me choose</option>
          {services.map((s) => (
            <option value={s.slug} key={s.slug}>{s.title}</option>
          ))}
        </select>
      </label>
      <label style={{ gridColumn: compact ? undefined : "1 / -1" }}>
        Message
        <textarea name="message" rows={compact ? 4 : 5} maxLength={2000} required placeholder="Tell us what you're working toward." />
      </label>
      <div style={{ gridColumn: compact ? undefined : "1 / -1" }}>
        <Button type="submit">Submit</Button>
      </div>
    </form>
  );
}
