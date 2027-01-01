import "@/app/crm.css";
import Link from "next/link";
import { requireRole } from "@/lib/access";
import { signOut } from "@/app/login/actions";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function EmployerLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole(["employer"]);
  return (
    <div className="wrap section">
      <header className="ws-head" style={{ alignItems: "center" }}>
        <nav style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
          <Link href="/employer" style={{ fontWeight: 700 }}>Employer</Link>
          <Link className="text-link" href="/employer/post">Post a role</Link>
          <Link className="text-link" href="/employer/submissions">Submitted</Link>
          <Link className="text-link" href="/employer/applicants">Applicants</Link>
        </nav>
        <form action={signOut}>
          <span style={{ color: "var(--ws-muted)", marginRight: "0.8rem" }}>{profile.full_name}</span>
          <Button type="submit" className="ghost">Sign out</Button>
        </form>
      </header>
      {children}
    </div>
  );
}
