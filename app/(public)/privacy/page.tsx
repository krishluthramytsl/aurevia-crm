import { site } from "@/lib/site";

export const metadata = { title: "Privacy notice" };

export default function Privacy() {
  return (
    <main className="wrap" style={{ maxWidth: 760, margin: "0 auto", padding: "6rem 1.25rem 4rem" }}>
      <h1>Privacy notice</h1>
      <p style={{ color: "var(--muted, #666)" }}>
        How {site.name} handles your personal data. This is a summary; contact us for the full policy.
      </p>

      <h2>What we collect</h2>
      <p>
        Account details (name, email), the information you add to your profile and applications,
        documents you upload, and records of your activity on the platform.
      </p>

      <h2>Why we use it</h2>
      <p>
        To create and run your account, match you with services and roles, communicate about your
        applications, and meet legal obligations. We rely on your consent for optional marketing and
        for making your profile discoverable to employers.
      </p>

      <h2>Your choices</h2>
      <p>
        You can change your marketing and discoverability choices at any time from your account, and
        you can set cookie preferences from the banner. You can ask us to access, correct or delete
        your data, subject to records we must keep by law.
      </p>

      <h2>Contact</h2>
      <p>
        For any privacy request, email <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </main>
  );
}
