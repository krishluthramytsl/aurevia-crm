import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateNotificationPrefs } from "./actions";
import { CHANNELS } from "./channels";

const LABEL: Record<(typeof CHANNELS)[number], string> = {
  interviews: "Interview invites and updates",
  offers: "Offers and offer changes",
  job_matches: "New jobs that match me",
  messages: "Messages from recruiters",
  announcements: "Company announcements",
};

export default async function NotificationSettings({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["user"]), searchParams]);
  const { data } = await db.auth.getUser();
  const prefs = ((data.user?.user_metadata?.notification_prefs ?? {}) as Record<string, boolean>);
  // Default on when the user has never set a preference.
  const isOn = (c: string) => (c in prefs ? prefs[c] : true);

  return (
    <>
      <h1>Notification settings</h1>
      <p>Choose which in-app notifications you receive. Account and security alerts are always sent.</p>
      {status === "saved" && <div className="notice ok" role="status">Preferences saved.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save.</div>}

      <section className="panel">
        <form className="form" action={updateNotificationPrefs}>
          {CHANNELS.map((c) => (
            <label key={c} style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
              <input type="checkbox" name={c} value="on" defaultChecked={isOn(c)} />
              {LABEL[c]}
            </label>
          ))}
          <div><SubmitButton pendingLabel="Saving…">Save preferences</SubmitButton></div>
        </form>
      </section>
    </>
  );
}
