"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/access";
import { signOut } from "@/app/login/actions";
import {
  Home,
  Chat,
  Plus,
  BarChart,
  Target,
  UserPlus,
  IdCard,
  Building,
  User,
  TrendingUp,
  AlertCircle,
  LogOut,
  Chevron,
  Buildings,
  Briefcase,
  Send,
  Award,
  PieChart,
  Settings,
  Clock,
} from "@/components/crm/icons";
import { Inbox, Book, Users, Shield } from "@/components/icons";

const icons = {
  Home,
  Chat,
  Inbox,
  Plus,
  BarChart,
  Target,
  UserPlus,
  IdCard,
  Building,
  User,
  TrendingUp,
  AlertCircle,
  Book,
  Users,
  Shield,
  Buildings,
  Briefcase,
  Send,
  Award,
  PieChart,
  Settings,
  Clock,
} as const;
type IconName = keyof typeof icons;

type Item = { href: string; label: string; icon: IconName; badge?: number; super?: boolean };
type Group = { section?: string; items: Item[] };

const groups: Group[] = [
  {
    items: [
      { href: "/crm/home", label: "Home", icon: "Home" },
      { href: "/crm/search", label: "Search", icon: "Target" },
      { href: "/crm/job-requests", label: "Job Requests", icon: "Inbox", super: true },
      { href: "/crm/pipeline", label: "Pipeline", icon: "Target" },
      { href: "/crm/onboarding", label: "Onboarding", icon: "Clock" },
      { href: "/crm/matches", label: "Matches", icon: "Target" },
      { href: "/crm/match-overview", label: "Match Overview", icon: "Target" },
      { href: "/crm/wording-check", label: "Wording Check", icon: "AlertCircle" },
      { href: "/crm/pay-transparency", label: "Pay Transparency", icon: "AlertCircle" },
      { href: "/crm/duplicates", label: "Duplicates", icon: "Users", super: true },
      { href: "/crm/blind-review", label: "Blind Review", icon: "Shield" },
      { href: "/crm/groups", label: "Groups", icon: "Users", super: true },
      { href: "/crm/trust-review", label: "Trust Review", icon: "AlertCircle", super: true },
      { href: "/crm/insights", label: "Insights", icon: "TrendingUp" },
      { href: "/crm/applications-report", label: "Applications Report", icon: "BarChart" },
      { href: "/crm/check-ins", label: "Check-ins", icon: "Clock" },
      { href: "/crm/city-tiers", label: "City Tiers", icon: "BarChart" },
      { href: "/crm/job-moderation", label: "Job Moderation", icon: "Shield", super: true },
      { href: "/crm/feed-moderation", label: "Feed Moderation", icon: "Shield", super: true },
      { href: "/crm/message-templates", label: "Message Templates", icon: "Chat" },
      { href: "/crm/event-log", label: "Event Log", icon: "TrendingUp", super: true },
      { href: "/crm/funnel", label: "Funnel", icon: "BarChart" },
      { href: "/crm/demand", label: "Demand", icon: "TrendingUp" },
      { href: "/crm/rate-trends", label: "Rate Trends", icon: "BarChart" },
      { href: "/crm/rediscovery", label: "Rediscovery", icon: "Users" },
      { href: "/crm/candidate-report", label: "Candidate Report", icon: "BarChart" },
      { href: "/crm/placements-report", label: "Placements Report", icon: "BarChart" },
      { href: "/crm/calculators", label: "Cost & Payout", icon: "BarChart" },
      { href: "/crm/fee-estimator", label: "Fee Estimator", icon: "BarChart" },
      { href: "/crm/quick-apply", label: "Quick Apply", icon: "Inbox" },
      { href: "/crm/daily-stats", label: "Daily Stats", icon: "BarChart" },
      { href: "/crm/screening-helper", label: "Screening Helper", icon: "Target" },
      { href: "/crm/client-health", label: "Client Health", icon: "Buildings" },
      { href: "/crm/stale-jobs", label: "Stale Jobs", icon: "AlertCircle" },
      { href: "/crm/upcoming-interviews", label: "Upcoming Interviews", icon: "Clock" },
      { href: "/crm/messages", label: "Messages", icon: "Chat" },
      { href: "/crm/inbox", label: "Inbox", icon: "Inbox" },
      { href: "/crm/support", label: "Support", icon: "AlertCircle" },
      { href: "/crm/support-metrics", label: "Support Metrics", icon: "PieChart" },
      { href: "/crm/announcements", label: "Announcements", icon: "Chat" },
      { href: "/crm/tasks", label: "Tasks", icon: "Inbox" },
      { href: "/crm/notices", label: "Notices", icon: "AlertCircle" },
      { href: "/crm/leave", label: "Leave", icon: "Clock" },
      { href: "/crm/concern-queue", label: "Concern Queue", icon: "AlertCircle" },
      { href: "/crm/tasks/new", label: "Create Task", icon: "Plus" },
    ],
  },
  {
    section: "My Department",
    items: [{ href: "/crm", label: "Sales", icon: "BarChart" }],
  },
  {
    section: "Quick Actions",
    items: [
      { href: "/crm/leads", label: "Lead Generation", icon: "Target" },
      { href: "/crm/candidates/enroll", label: "Enroll Candidate", icon: "UserPlus" },
      { href: "/crm/bulk-import", label: "Bulk Import", icon: "UserPlus", super: true },
      { href: "/crm/candidates", label: "Candidates", icon: "IdCard" },
      { href: "/crm/hrms", label: "HRMS", icon: "Building" },
    ],
  },
  {
    section: "Pipeline",
    items: [
      { href: "/crm/clients", label: "Clients", icon: "Buildings" },
      { href: "/crm/contacts", label: "Contacts", icon: "IdCard" },
      { href: "/crm/jobs", label: "Job Orders", icon: "Briefcase" },
      { href: "/crm/submissions", label: "Submissions", icon: "Send" },
      { href: "/crm/interviews", label: "Interviews", icon: "Clock" },
      { href: "/crm/scorecards", label: "Scorecards", icon: "IdCard" },
      { href: "/crm/sourcing", label: "Smart Sourcing", icon: "Target" },
      { href: "/crm/applications", label: "Applications", icon: "Inbox" },
      { href: "/crm/job-reports", label: "Job Reports", icon: "Shield" },
      { href: "/crm/find-candidates", label: "Find Candidates", icon: "IdCard" },
      { href: "/crm/talent-pool", label: "Talent Pool", icon: "Users" },
      { href: "/crm/projects", label: "Projects", icon: "Target" },
      { href: "/crm/events", label: "Events", icon: "Clock" },
      { href: "/crm/assessments", label: "Assessments", icon: "Book" },
      { href: "/crm/verifications", label: "Verifications", icon: "Shield" },
      { href: "/crm/bd", label: "Business Development", icon: "TrendingUp" },
      { href: "/crm/company-pages", label: "Company Pages", icon: "Buildings" },
      { href: "/crm/referrals", label: "Referrals", icon: "UserPlus" },
      { href: "/crm/referral-metrics", label: "Referral Metrics", icon: "PieChart" },
      { href: "/crm/credits", label: "Credits", icon: "Award" },
      { href: "/crm/analytics", label: "Analytics", icon: "PieChart" },
      { href: "/crm/salaries", label: "Salary Data", icon: "BarChart" },
      { href: "/crm/client-insights", label: "Client Insights", icon: "PieChart" },
      { href: "/crm/trends", label: "Trends", icon: "TrendingUp" },
      { href: "/crm/audit-log", label: "Audit Log", icon: "Book", super: true },
      { href: "/crm/offers", label: "Offers", icon: "Send" },
      { href: "/crm/offer-metrics", label: "Offer Metrics", icon: "PieChart" },
      { href: "/crm/joining", label: "Joining", icon: "IdCard" },
      { href: "/crm/placements", label: "Placements", icon: "Award" },
      { href: "/crm/invoices", label: "Invoices", icon: "Book" },
    ],
  },
  {
    section: "Me",
    items: [
      { href: "/crm/profile", label: "My Profile", icon: "User" },
      { href: "/crm/performance", label: "My Performance", icon: "TrendingUp" },
      { href: "/crm/concerns", label: "My Concerns", icon: "AlertCircle" },
    ],
  },
  {
    section: "Admin",
    items: [
      { href: "/crm/enrollments", label: "Enrollments", icon: "Book" },
      { href: "/crm/reports", label: "Reports", icon: "PieChart" },
      { href: "/crm/content", label: "Services", icon: "Book", super: true },
      { href: "/crm/taxonomy", label: "Taxonomy", icon: "Book", super: true },
      { href: "/crm/help", label: "Help Centre", icon: "Book", super: true },
      { href: "/crm/users", label: "Users & Roles", icon: "Users", super: true },
      { href: "/crm/audit", label: "Audit Log", icon: "Shield", super: true },
      { href: "/crm/blocklist", label: "Blocklist", icon: "Shield", super: true },
      { href: "/crm/erasure", label: "Erasure Queue", icon: "Shield" },
      { href: "/crm/exports", label: "Exports", icon: "Inbox", super: true },
      { href: "/crm/demo-data", label: "Demo Data", icon: "Plus", super: true },
      { href: "/crm/settings", label: "Settings", icon: "Settings", super: true },
    ],
  },
];

function useActiveHref(allHrefs: string[]) {
  const pathname = usePathname();
  // Longest matching prefix wins, so /crm/candidates/enroll beats /crm/candidates.
  let best = "";
  for (const href of allHrefs) {
    const match = href === "/crm" ? pathname === "/crm" : pathname === href || pathname.startsWith(href + "/");
    if (match && href.length > best.length) best = href;
  }
  return best;
}

export function WorkspaceSidebar({
  role,
  name,
  employeeId,
  unread = 0,
  collapsed = false,
  onToggleCollapse,
}: {
  role: Role;
  name?: string | null;
  employeeId?: string | null;
  unread?: number;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const roleLabel = role === "super_admin" ? "Super Admin" : role === "admin" ? "Admin" : "Candidate";

  const visibleGroups: Group[] =
    role === "user"
      ? [
          {
            items: [
              { href: "/portal", label: "My Services", icon: "IdCard" },
              { href: "/portal/activity", label: "Activity", icon: "TrendingUp" },
              { href: "/portal/profile-score", label: "Profile Strength", icon: "BarChart" },
              { href: "/portal/privacy", label: "Privacy", icon: "Shield" },
              { href: "/portal/notification-settings", label: "Notifications", icon: "AlertCircle" },
              { href: "/portal/tasks", label: "My Tasks", icon: "Plus" },
              { href: "/portal/interviews", label: "My Interviews", icon: "Clock" },
              { href: "/portal/interview-prep", label: "Interview Prep", icon: "Book" },
              { href: "/portal/resources", label: "Resources", icon: "Book" },
              { href: "/portal/attendance", label: "Attendance", icon: "Clock" },
              { href: "/portal/leave", label: "Leave", icon: "Clock" },
              { href: "/portal/applications", label: "Applications", icon: "Briefcase" },
              { href: "/portal/saved-jobs", label: "Saved Jobs", icon: "Book" },
              { href: "/portal/jobs-for-you", label: "Jobs for You", icon: "Target" },
              { href: "/portal/events", label: "Events", icon: "Clock" },
              { href: "/portal/assessments", label: "Assessments", icon: "Book" },
              { href: "/portal/verify", label: "Verification", icon: "Shield" },
              { href: "/portal/offers", label: "My Offers", icon: "Award" },
              { href: "/portal/network", label: "My Network", icon: "Users" },
              { href: "/portal/following", label: "Following", icon: "Users" },
              { href: "/portal/security", label: "Security", icon: "Shield" },
              { href: "/portal/feed", label: "Feed", icon: "Chat" },
              { href: "/portal/groups", label: "Groups", icon: "Users" },
              { href: "/portal/documents", label: "Documents", icon: "Book" },
              { href: "/portal/share", label: "Share Documents", icon: "Send" },
              { href: "/portal/messages", label: "Messages", icon: "Chat" },
              { href: "/portal/concerns", label: "Raise a Concern", icon: "AlertCircle" },
              { href: "/portal/support", label: "Support", icon: "Chat" },
              { href: "/portal/refer", label: "Refer a Friend", icon: "UserPlus" },
              { href: "/portal/salaries", label: "Salary Insights", icon: "BarChart" },
              { href: "/portal/profile", label: "My Profile", icon: "User" },
            ],
          },
        ]
      : groups.map((g) => ({ section: g.section, items: g.items.filter((i) => !i.super || role === "super_admin") }));

  // Live badge: Inbox for staff, Messages for candidates.
  const badgeHref = role === "user" ? "/portal/messages" : "/crm/inbox";

  const active = useActiveHref(visibleGroups.flatMap((g) => g.items.map((i) => i.href)));
  const initials = (name || "User").trim().slice(0, 1).toUpperCase() || "U";
  const empId = employeeId ? `EMP-${employeeId.replace(/-/g, "").slice(0, 6).toUpperCase()}` : "—";

  return (
    <aside className="ws-side">
      <Link className="ws-logo" href={role === "user" ? "/portal" : "/crm/home"} aria-label="Aurevia CRM">
        <span className="mk">A</span>
        <span>
          <b>Aurevia</b>
          <span>Recruitment CRM</span>
        </span>
      </Link>
      <span className="role-chip ws-rolechip">{roleLabel}</span>

      <nav className="ws-nav">
        {visibleGroups.map((g, gi) => (
          <div key={g.section || `g${gi}`} className="ws-group">
            {g.section && <p className="ws-section">{g.section}</p>}
            {g.items.map((l) => {
              const Icon = icons[l.icon];
              const badge = l.href === badgeHref ? unread : l.badge || 0;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={active === l.href ? "active" : ""}
                  title={l.label}
                >
                  <Icon />
                  <span className="ws-label">{l.label}</span>
                  {badge ? <span className="ws-badge">{badge}</span> : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="ws-user">
        <span className="av">{initials}</span>
        <span className="ws-label" style={{ minWidth: 0 }}>
          <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {name || "Team member"}
          </b>
          <span>{empId} · {roleLabel}</span>
        </span>
      </div>
      <form action={signOut}>
        <button type="submit" className="side-link">
          <LogOut /> <span className="ws-label">Sign Out</span>
        </button>
      </form>
      {onToggleCollapse && (
        <button type="button" className="side-link ws-collapse-btn" onClick={onToggleCollapse}>
          <Chevron style={{ transform: collapsed ? "rotate(180deg)" : undefined }} />
          <span className="ws-label">Collapse</span>
        </button>
      )}
    </aside>
  );
}
