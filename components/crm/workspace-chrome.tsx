"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/access";
import { WorkspaceSidebar } from "@/components/workspace-sidebar";
import { Search, Clock, Sun, Moon } from "@/components/crm/icons";
import { NotificationBell, type Notification } from "@/components/crm/notification-bell";

const TITLES: { prefix: string; title: string }[] = [
  { prefix: "/crm/home", title: "Home" },
  { prefix: "/crm/search", title: "Search" },
  { prefix: "/crm/audit-log", title: "Audit Log" },
  { prefix: "/crm/contacts", title: "Client Contacts" },
  { prefix: "/crm/job-requests", title: "Job Requests" },
  { prefix: "/crm/pipeline", title: "Pipeline" },
  { prefix: "/crm/onboarding", title: "Onboarding" },
  { prefix: "/crm/match-overview", title: "Match Overview" },
  { prefix: "/crm/wording-check", title: "Wording Check" },
  { prefix: "/crm/pay-transparency", title: "Pay Transparency" },
  { prefix: "/crm/duplicates", title: "Duplicate Candidates" },
  { prefix: "/crm/blind-review", title: "Blind Review" },
  { prefix: "/crm/trust-review", title: "Trust Review" },
  { prefix: "/crm/applications-report", title: "Applications Report" },
  { prefix: "/crm/check-ins", title: "Post-hire Check-ins" },
  { prefix: "/crm/city-tiers", title: "City Tiers" },
  { prefix: "/crm/bulk-import", title: "Bulk Import" },
  { prefix: "/crm/insights", title: "Insights" },
  { prefix: "/crm/job-moderation", title: "Job Moderation" },
  { prefix: "/crm/matches", title: "Candidate Matches" },
  { prefix: "/crm/funnel", title: "Pipeline Funnel" },
  { prefix: "/crm/demand", title: "Demand" },
  { prefix: "/crm/rate-trends", title: "Rate Trends" },
  { prefix: "/crm/placements-report", title: "Placements Report" },
  { prefix: "/crm/calculators", title: "Cost & Payout" },
  { prefix: "/crm/screening-helper", title: "Screening Helper" },
  { prefix: "/crm/client-health", title: "Client Health" },
  { prefix: "/crm/stale-jobs", title: "Stale Jobs" },
  { prefix: "/crm/upcoming-interviews", title: "Upcoming Interviews" },
  { prefix: "/crm/candidate-report", title: "Candidate Report" },
  { prefix: "/crm/rediscovery", title: "Bench Rediscovery" },
  { prefix: "/crm/messages", title: "Messages" },
  { prefix: "/crm/inbox", title: "Inbox" },
  { prefix: "/crm/support-metrics", title: "Support Metrics" },
  { prefix: "/crm/announcements", title: "Announcements" },
  { prefix: "/crm/offer-metrics", title: "Offer Metrics" },
  { prefix: "/crm/scorecards", title: "Scorecards" },
  { prefix: "/crm/support", title: "Support" },
  { prefix: "/portal/support", title: "Support" },
  { prefix: "/portal/activity", title: "Activity" },
  { prefix: "/portal/profile-score", title: "Profile Strength" },
  { prefix: "/portal/notification-settings", title: "Notification Settings" },
  { prefix: "/portal/network", title: "My Network" },
  { prefix: "/portal/security", title: "Security" },
  { prefix: "/portal/feed", title: "Feed" },
  { prefix: "/portal/groups", title: "Groups" },
  { prefix: "/crm/groups", title: "Groups" },
  { prefix: "/portal/delete-account", title: "Delete Account" },
  { prefix: "/portal/privacy", title: "Privacy Centre" },
  { prefix: "/portal/share", title: "Share Documents" },
  { prefix: "/crm/referral-metrics", title: "Referral Metrics" },
  { prefix: "/crm/referrals", title: "Referrals" },
  { prefix: "/crm/taxonomy", title: "Taxonomy" },
  { prefix: "/crm/help", title: "Help Centre" },
  { prefix: "/crm/exports", title: "Exports" },
  { prefix: "/crm/demo-data", title: "Demo Data" },
  { prefix: "/crm/joining", title: "Joining" },
  { prefix: "/crm/blocklist", title: "Blocklist" },
  { prefix: "/crm/salaries", title: "Salary Moderation" },
  { prefix: "/crm/client-insights", title: "Client Insights" },
  { prefix: "/crm/trends", title: "Activity Trends" },
  { prefix: "/portal/salaries", title: "Salary Insights" },
  { prefix: "/portal/refer", title: "Refer a Friend" },
  { prefix: "/crm/tasks/new", title: "Create Task" },
  { prefix: "/crm/tasks", title: "Tasks" },
  { prefix: "/crm/notices", title: "Notice Board" },
  { prefix: "/crm/leads", title: "Lead Management" },
  { prefix: "/crm/candidates/enroll", title: "Quick Candidate Enrollment" },
  { prefix: "/crm/candidates", title: "Candidate Pipeline" },
  { prefix: "/crm/hrms", title: "HRMS" },
  { prefix: "/crm/profile", title: "My Profile" },
  { prefix: "/crm/performance", title: "My Performance" },
  { prefix: "/crm/concerns", title: "My Concerns" },
  { prefix: "/portal/tasks", title: "My Tasks" },
  { prefix: "/portal/documents", title: "My Documents" },
  { prefix: "/portal/messages", title: "Messages" },
  { prefix: "/portal/concerns", title: "Raise a Concern" },
  { prefix: "/portal/profile", title: "My Profile" },
  { prefix: "/crm/interviews", title: "Interviews" },
  { prefix: "/crm/sourcing", title: "Smart Sourcing" },
  { prefix: "/crm/applications", title: "Applications" },
  { prefix: "/crm/job-reports", title: "Job Reports" },
  { prefix: "/crm/find-candidates", title: "Find Candidates" },
  { prefix: "/crm/talent-pool", title: "Talent Pool" },
  { prefix: "/crm/projects", title: "Projects" },
  { prefix: "/crm/events", title: "Events" },
  { prefix: "/crm/assessments", title: "Assessments" },
  { prefix: "/crm/verifications", title: "Verifications" },
  { prefix: "/crm/bd", title: "Business Development" },
  { prefix: "/crm/company-pages", title: "Company Pages" },
  { prefix: "/crm/credits", title: "Credits" },
  { prefix: "/crm/analytics", title: "Analytics" },
  { prefix: "/crm/offers", title: "Offers" },
  { prefix: "/portal/interview-prep", title: "Interview Prep" },
  { prefix: "/portal/resources", title: "Career Resources" },
  { prefix: "/portal/jobs-for-you", title: "Jobs for You" },
  { prefix: "/portal/attendance", title: "Attendance" },
  { prefix: "/portal/leave", title: "Leave" },
  { prefix: "/crm/leave", title: "Leave Requests" },
  { prefix: "/crm/concern-queue", title: "Concern Queue" },
  { prefix: "/portal/interviews", title: "My Interviews" },
  { prefix: "/portal/applications", title: "Applications" },
  { prefix: "/portal/saved-jobs", title: "Saved Jobs" },
  { prefix: "/portal/events", title: "Events" },
  { prefix: "/portal/assessments", title: "Assessments" },
  { prefix: "/portal/verify", title: "Verification" },
  { prefix: "/portal/offers", title: "My Offers" },
  { prefix: "/crm/enrollments", title: "Enrollments" },
  { prefix: "/crm/content", title: "Services" },
  { prefix: "/crm/users", title: "Users & Roles" },
  { prefix: "/crm/audit", title: "Audit Log" },
  { prefix: "/portal", title: "My Services" },
  { prefix: "/crm", title: "Sales Overview" },
];

function titleFor(pathname: string) {
  // Longest prefix wins.
  let best = { prefix: "", title: "Workspace" };
  for (const t of TITLES) {
    const m = t.prefix === "/crm" ? pathname === "/crm" : pathname === t.prefix || pathname.startsWith(t.prefix);
    if (m && t.prefix.length > best.prefix.length) best = t;
  }
  return best.title;
}

function Clockwork() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const label = now
    ? now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "--:--:--";
  return (
    <span className="ws-chip" suppressHydrationWarning>
      <Clock /> {label}
    </span>
  );
}

export function WorkspaceChrome({
  role,
  name,
  employeeId,
  unread = 0,
  notifications = [],
  children,
}: {
  role: Role;
  name?: string | null;
  employeeId?: string | null;
  unread?: number;
  notifications?: Notification[];
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ws-theme");
      if (saved === "dark" || saved === "light") setTheme(saved);
    } catch {}
  }, []);

  const toggleTheme = () => {
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("ws-theme", next);
      } catch {}
      return next;
    });
  };

  return (
    <div className="workspace" data-ws-theme={theme}>
      <div className={`ws-shell${collapsed ? " ws-collapsed" : ""}`}>
        <WorkspaceSidebar
          role={role}
          name={name}
          employeeId={employeeId}
          unread={unread}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />
        <div className="ws-main">
          <div className="ws-topbar">
            <span className="page">{titleFor(pathname)}</span>
            <div className="right">
              <Clockwork />
              <button type="button" className="ws-chip ws-search" aria-label="Search">
                <Search /> Search <kbd className="ws-kbd">⌘K</kbd>
              </button>
              <button
                type="button"
                className="ws-iconbtn"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              >
                {theme === "dark" ? <Sun /> : <Moon />}
              </button>
              <NotificationBell unread={unread} items={notifications} />
            </div>
          </div>
          <div className="ws-body">{children}</div>
        </div>
      </div>
    </div>
  );
}
