// Single source of truth for Aurevia brand content.
export const site = {
  name: "Aurevia",
  tagline: "Powering Careers to Rise and Rule",
  intro:
    "We connect talent with real opportunities through smart recruitment and career support.",
  subIntro:
    "Powering careers to rise and rule in the competitive U.S. job market.",
  description:
    "US staffing and AI tech career consulting. Aurevia connects technology talent with real opportunities through smart recruitment, training, and interview support.",
  email: "info@aurevia.com",
  phone: "+1 (787) 973 3266",
  phoneHref: "+17879733266",
  location: "Cheyenne, Wyoming, USA",
  copyright: "© 2026 Aurevia. All rights reserved.",
  social: {
    facebook: "https://www.facebook.com/",
    instagram: "https://www.instagram.com/",
    tiktok: "https://tiktok.com/",
    x: "https://x.com/",
  },
} as const;

export const nav = [
  { href: "/", label: "Home" },
  { href: "/jobs", label: "Jobs" },
  { href: "/services", label: "Services" },
  { href: "/employers", label: "For Employers" },
  { href: "/about", label: "About us" },
  { href: "/approach", label: "Our approach" },
  { href: "/faq", label: "FAQ" },
] as const;

// For Employers page.
export const employerPoints = [
  {
    title: "Vetted technology talent",
    body: "Pre-screened candidates matched to your stack, seniority and timeline — not a résumé dump.",
  },
  {
    title: "Flexible engagement",
    body: "Contract, contract-to-hire, or direct placement. Scale your team without the overhead.",
  },
  {
    title: "Faster time-to-hire",
    body: "We source, screen and coordinate interviews, so your hiring managers only meet qualified finalists.",
  },
  {
    title: "Lower hiring risk",
    body: "Replacement guarantees and a trial period on contract-to-hire mean you commit with confidence.",
  },
] as const;

// FAQ page.
export const faqs = [
  {
    q: "Who do you work with?",
    a: "Technology professionals pursuing roles in the United States — from new graduates to senior engineers — and the employers who hire them.",
  },
  {
    q: "Do you guarantee a job?",
    a: "No one honestly can. We maximize your odds with smart recruitment, strong materials, real interview practice, and access to our employer network — then advocate for you through the process.",
  },
  {
    q: "Do you help with visa sponsorship?",
    a: "Yes. We help you target sponsorship-friendly employers and prepare for H-1B, OPT and CPT timelines. We provide guidance, not legal advice.",
  },
  {
    q: "How does it start?",
    a: "Fill out the contact form. We'll reach out within about 48 hours to discuss your goals and the right service, and scope the work before anything begins.",
  },
  {
    q: "How much does it cost?",
    a: "It depends on the service and scope. We agree on the plan and pricing with you up front — no surprises.",
  },
  {
    q: "Are you a staffing agency or a coaching service?",
    a: "Both. We combine staffing and placement with hands-on career support, so talent and opportunity meet faster.",
  },
] as const;

// Stats band (marketing figures for the luxury layout).
export const stats = [
  { value: 500, suffix: "+", label: "Careers elevated" },
  { value: 48, suffix: "h", label: "Avg. first response" },
  { value: 92, suffix: "%", label: "Interview-to-offer lift" },
  { value: 50, suffix: "", label: "U.S. states served" },
] as const;

// Process steps (mirrors the CRM lead lifecycle: new → contacted → qualified → enrolled).
export const process = [
  {
    no: "01",
    title: "Discuss your goals",
    body: "Share your target roles, experience, and timeline. We map where you are against where the U.S. market is hiring.",
  },
  {
    no: "02",
    title: "Agree on the scope",
    body: "Review the service, milestones, and deliverables. No surprises — you approve the plan before we begin.",
  },
  {
    no: "03",
    title: "Do the work together",
    body: "Your advisor drives profile optimization, training, and mock interviews with focused, candid feedback.",
  },
  {
    no: "04",
    title: "Rise and rule",
    body: "Track next actions and deliverables in your private candidate portal — all the way to the offer.",
  },
] as const;

// Canonical service catalog — the full range a US staffing / tech-career firm offers.
// Merged with the Supabase catalog by slug (DB rows win), so the site shows all of
// these even before the database is reseeded.
export const fallbackServices = [
  {
    slug: "profile-optimization",
    title: "Profile Optimization",
    summary:
      "Position your résumé and LinkedIn profile around the roles you want.",
    description:
      "We rewrite your résumé and LinkedIn around your target roles — keyword-aligned for ATS, recruiter-ready, and built to pass the six-second scan. Discuss your goals and existing materials, review proposed changes, and approve the final deliverables.",
  },
  {
    slug: "technical-training",
    title: "Technical Training",
    summary: "Build practical, job-ready skills for your target technology role.",
    description:
      "A structured training track mapped to real job requirements — hands-on projects, milestones, and practice assignments. Your advisor reviews your current experience and builds a plan to close the gaps employers screen for.",
  },
  {
    slug: "interview-preparation",
    title: "Interview Preparation",
    summary:
      "Practice technical and behavioral interviews with focused feedback.",
    description:
      "Mock interviews for the formats you'll actually face — coding, system design, and behavioral — with candid, specific feedback and an action list after each session. Walk in calm and ready.",
  },
  {
    slug: "staffing-placement",
    title: "Staffing & Job Placement",
    summary: "Get matched and placed into real openings with U.S. employers.",
    description:
      "We connect you to live roles across our employer network, advocate for you through the hiring process, and coordinate interviews and offers. Smart, recruiter-led matching — not another job board.",
  },
  {
    slug: "visa-sponsorship-support",
    title: "Visa & Sponsorship Support",
    summary: "Guidance for H-1B, OPT, CPT and sponsorship-friendly employers.",
    description:
      "Navigate work authorization with confidence. We help you target sponsorship-friendly employers, understand timelines for H-1B, OPT and CPT, and prepare the documentation hiring teams expect. We provide guidance, not legal advice.",
  },
  {
    slug: "career-coaching",
    title: "Career Coaching",
    summary: "1:1 coaching on strategy, positioning, salary and negotiation.",
    description:
      "Ongoing, personal guidance from an advisor who knows the U.S. tech market — career strategy, role targeting, personal branding, and offer and salary negotiation so you capture the full value of your next move.",
  },
  {
    slug: "employer-solutions",
    title: "Employer Solutions",
    summary: "Contract, contract-to-hire and direct placement for employers.",
    description:
      "For companies hiring technology talent: vetted candidates, contract and contract-to-hire staffing, and direct placement. We handle sourcing, screening and coordination so your team hires faster with less risk.",
  },
  {
    slug: "job-search-strategy",
    title: "Job Search Strategy",
    summary: "A targeted plan, pipeline and weekly accountability to land faster.",
    description:
      "Stop spraying applications. We build a focused target list, outreach templates, and an application pipeline, then keep you accountable week over week until the offer lands.",
  },
] as const;

// Remote photography (Unsplash — corporate / office / city themes).
const u = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
export const images = {
  heroHome: u("photo-1486406146926-c627a92ad1ab", 2200), // glass office towers
  heroServices: u("photo-1497366754035-f200968a6e72", 2000), // modern office interior
  heroEmployers: u("photo-1522071820081-009f0129c71c", 2000), // team collaborating
  heroAbout: u("photo-1460925895917-afdab827c52f", 2000), // analytics / strategy desk
  heroApproach: u("photo-1454165804606-c3d57bc86b40", 2000), // planning desk
  heroFaq: u("photo-1521791136064-7986c2920216", 2000), // handshake / meeting
  heroContact: u("photo-1577412647305-991150c7d163", 2000), // skyline dusk
  focus: u("photo-1600880292203-757bb62b4baf", 1400), // consulting meeting
  cta: u("photo-1517048676732-d65bc937f952", 2000), // team meeting
  about: u("photo-1552581234-26160f608093", 1400), // colleagues working
} as const;

// "Our focus" grid (Growth · Efficiency · Innovation · Analysis).
export const focusAreas = [
  {
    icon: "growth",
    title: "Growth",
    body: "We build candidate pipelines and career plans that compound — more interviews, stronger offers, faster progression.",
  },
  {
    icon: "gauge",
    title: "Efficiency",
    body: "Recruiter-led screening and clear scopes cut wasted cycles, so hiring managers meet only qualified finalists.",
  },
  {
    icon: "spark",
    title: "Innovation",
    body: "AI-informed matching and modern training keep candidates and employers ahead of a fast-moving tech market.",
  },
  {
    icon: "chart",
    title: "Analysis",
    body: "Every engagement is measured — market fit, role targeting and interview outcomes reviewed and tuned each week.",
  },
] as const;

// Recent placements / project cards (dark navy showcase section).
export const placements = [
  {
    tag: "Direct hire",
    role: "Senior Software Engineer",
    detail: "Placed with a Series B fintech in Austin, TX — offer in 23 days.",
    image: u("photo-1498050108023-c5249f4df085", 1200),
  },
  {
    tag: "Contract-to-hire",
    role: "Data / ML Engineer",
    detail: "Converted to full-time after a 3-month contract with a healthcare SaaS.",
    image: u("photo-1517180102446-f3ece451e9d8", 1200),
  },
  {
    tag: "Direct hire",
    role: "Cloud & DevOps Lead",
    detail: "Sponsorship-friendly employer in Seattle, WA — two competing offers.",
    image: u("photo-1522199755839-a2bacb67c546", 1200),
  },
] as const;

// Testimonials.
export const testimonials = [
  {
    quote:
      "Aurevia rebuilt my résumé, ran four mock interviews, and coached me through negotiation. I signed an offer 11% above the first number.",
    name: "Priya N.",
    role: "Backend Engineer, placed in Dallas",
    initials: "PN",
  },
  {
    quote:
      "As a hiring manager I get a clean shortlist, not a résumé dump. They understand our stack and only send people who can actually do the job.",
    name: "Marcus T.",
    role: "Director of Engineering, SaaS",
    initials: "MT",
  },
  {
    quote:
      "The visa guidance alone was worth it. They helped me target sponsorship-friendly employers and prepare for the OPT-to-H-1B timeline.",
    name: "Diego R.",
    role: "Full-stack Developer, OPT",
    initials: "DR",
  },
] as const;

// ------------------------------------------------------------
// Rich per-service detail — powers the creative service pages.
// Keyed by slug; icon is a key into the service page's icon map.
// ------------------------------------------------------------
export type ServiceDetail = {
  icon: string;
  tagline: string;
  image: string;
  chips: string[]; // duration / format / level badges
  outcomes: { value: string; label: string }[];
  forWhom: string;
  deliverables: { title: string; body: string }[];
  steps: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
};

export const serviceDetails: Record<string, ServiceDetail> = {
  "profile-optimization": {
    icon: "spark",
    tagline: "Make recruiters stop scrolling.",
    image: u("photo-1517245386807-bb43f82c33c4", 1600),
    chips: ["1–2 weeks", "Résumé + LinkedIn", "All levels"],
    outcomes: [
      { value: "3x", label: "More recruiter views" },
      { value: "6s", label: "Pass the scan test" },
      { value: "100%", label: "ATS-aligned" },
    ],
    forWhom:
      "Engineers and tech professionals whose applications disappear into the void — strong on paper, invisible to recruiters and ATS filters.",
    deliverables: [
      { title: "Keyword-mapped résumé", body: "Rewritten around your target roles and parsed cleanly by every major ATS." },
      { title: "LinkedIn overhaul", body: "Headline, About, experience and skills rebuilt to surface in recruiter search." },
      { title: "Impact bullet rework", body: "Vague duties turned into quantified, outcome-led achievements." },
      { title: "Role-targeting map", body: "A shortlist of titles and keywords your profile should rank for." },
    ],
    steps: [
      { title: "Audit", body: "We review your current materials against the roles you actually want." },
      { title: "Rewrite", body: "Résumé and LinkedIn rebuilt for ATS, keywords and the six-second scan." },
      { title: "Review", body: "You approve every change in a working session — nothing ships without your sign-off." },
      { title: "Launch", body: "Final files delivered, plus a target-role list to apply with confidence." },
    ],
    faqs: [
      { q: "Do you write it for me or with me?", a: "With you. You approve the direction and every major change — it stays authentically yours." },
      { q: "Which formats do I get?", a: "An ATS-safe document plus a polished version, and your live LinkedIn updated directly." },
    ],
  },
  "technical-training": {
    icon: "book",
    tagline: "Close the gaps employers screen for.",
    image: u("photo-1498050108023-c5249f4df085", 1600),
    chips: ["4–12 weeks", "Hands-on projects", "Role-mapped"],
    outcomes: [
      { value: "1:1", label: "Dedicated advisor" },
      { value: "100%", label: "Project-based" },
      { value: "0", label: "Filler lectures" },
    ],
    forWhom:
      "Career switchers and engineers leveling up for a specific target role, who learn faster by building than by watching courses.",
    deliverables: [
      { title: "Skills gap analysis", body: "A clear read on where you are versus what your target roles require." },
      { title: "Structured track", body: "Milestones and practice assignments mapped to real job descriptions." },
      { title: "Portfolio projects", body: "Build work you can actually show and talk through in interviews." },
      { title: "Weekly feedback", body: "Candid code and progress reviews so you never drift off course." },
    ],
    steps: [
      { title: "Assess", body: "Map your current experience against the requirements of your target role." },
      { title: "Plan", body: "A milestone track built to close the gaps that matter most." },
      { title: "Build", body: "Hands-on projects with weekly check-ins and direct feedback." },
      { title: "Prove", body: "Finish with portfolio work and talking points ready for interviews." },
    ],
    faqs: [
      { q: "Is this a fixed curriculum?", a: "No. The track is built around your gaps and your target roles, then adjusted as you progress." },
      { q: "How much time per week?", a: "Most candidates commit 6–10 focused hours; we scope the pace with you up front." },
    ],
  },
  "interview-preparation": {
    icon: "users",
    tagline: "Walk in calm. Walk out with an offer.",
    image: u("photo-1521737711867-e3b97375f902", 1600),
    chips: ["Per-session", "Coding + system design", "Behavioral"],
    outcomes: [
      { value: "92%", label: "Interview-to-offer lift" },
      { value: "Real", label: "Formats you'll face" },
      { value: "48h", label: "Feedback turnaround" },
    ],
    forWhom:
      "Candidates who freeze under pressure, ramble through behavioral questions, or stall on system design — not for lack of skill, but lack of reps.",
    deliverables: [
      { title: "Mock coding rounds", body: "Timed problems in the style of your target companies, with live think-aloud coaching." },
      { title: "System design practice", body: "Structured frameworks so you lead the conversation instead of guessing." },
      { title: "Behavioral drills", body: "STAR-ready stories built from your real experience." },
      { title: "Action list", body: "A specific, prioritized fix-list after every session." },
    ],
    steps: [
      { title: "Calibrate", body: "We identify the formats and companies you're interviewing for." },
      { title: "Practice", body: "Realistic mock rounds with candid, specific feedback." },
      { title: "Refine", body: "Drill the weak spots until they become strengths." },
      { title: "Perform", body: "Walk into the real thing rehearsed and composed." },
    ],
    faqs: [
      { q: "Can we focus on one company?", a: "Yes — we tailor mocks to the formats and bar of the specific employers you're targeting." },
      { q: "What if I'm already interviewing?", a: "We can run focused sessions between rounds with fast feedback turnaround." },
    ],
  },
  "staffing-placement": {
    icon: "briefcase",
    tagline: "Not a job board. A recruiter in your corner.",
    image: u("photo-1522071820081-009f0129c71c", 1600),
    chips: ["Ongoing", "Employer network", "Recruiter-led"],
    outcomes: [
      { value: "500+", label: "Careers elevated" },
      { value: "50", label: "U.S. states served" },
      { value: "Live", label: "Real openings" },
    ],
    forWhom:
      "Qualified technologists tired of applying into black holes — ready to be matched and advocated for into roles that actually exist.",
    deliverables: [
      { title: "Role matching", body: "We connect your profile to live openings across our employer network." },
      { title: "Active advocacy", body: "A recruiter pushes your candidacy and gets you past the résumé pile." },
      { title: "Interview coordination", body: "Scheduling, prep and logistics handled end to end." },
      { title: "Offer support", body: "Guidance through offers, timelines and negotiation." },
    ],
    steps: [
      { title: "Match", body: "Your skills and goals mapped against live roles in our network." },
      { title: "Submit", body: "We present you directly to hiring teams — not an application queue." },
      { title: "Advocate", body: "We coordinate interviews and push your candidacy through." },
      { title: "Close", body: "Support all the way to a signed offer." },
    ],
    faqs: [
      { q: "Does placement cost me anything?", a: "We scope engagement and any fees transparently up front — no surprises." },
      { q: "What roles do you place?", a: "Software, data/ML, cloud/DevOps, product, design and security across the U.S." },
    ],
  },
  "visa-sponsorship-support": {
    icon: "shield",
    tagline: "Target the employers who actually sponsor.",
    image: u("photo-1454165804606-c3d57bc86b40", 1600),
    chips: ["Guidance", "H-1B · OPT · CPT", "Not legal advice"],
    outcomes: [
      { value: "Clear", label: "Timeline mapping" },
      { value: "Targeted", label: "Sponsor-friendly list" },
      { value: "Ready", label: "Documentation" },
    ],
    forWhom:
      "International talent on OPT/CPT or seeking H-1B who need to aim at sponsorship-friendly employers and prepare for the timelines that trip people up.",
    deliverables: [
      { title: "Sponsor targeting", body: "A focused list of employers with a track record of sponsorship." },
      { title: "Timeline map", body: "Plain-English guidance on OPT, CPT and H-1B windows and deadlines." },
      { title: "Document prep", body: "Get the paperwork hiring teams expect in order ahead of time." },
      { title: "Positioning", body: "How to raise sponsorship in interviews without losing the room." },
    ],
    steps: [
      { title: "Clarify", body: "We map your current status and the timelines that apply to you." },
      { title: "Target", body: "Build a shortlist of sponsorship-friendly employers." },
      { title: "Prepare", body: "Get documentation and positioning ready before you apply." },
      { title: "Navigate", body: "Ongoing guidance as you move through the process." },
    ],
    faqs: [
      { q: "Do you provide legal advice?", a: "No. We provide practical guidance and targeting; immigration law stays with licensed attorneys." },
      { q: "Can you guarantee sponsorship?", a: "No one honestly can. We maximize your odds by aiming you at the right employers and timelines." },
    ],
  },
  "career-coaching": {
    icon: "target",
    tagline: "Capture the full value of your next move.",
    image: u("photo-1552664730-d307ca884978", 1600),
    chips: ["Ongoing 1:1", "Strategy + negotiation", "Senior-friendly"],
    outcomes: [
      { value: "11%+", label: "Typical offer lift" },
      { value: "1:1", label: "Personal advisor" },
      { value: "U.S.", label: "Market expertise" },
    ],
    forWhom:
      "Professionals at an inflection point — negotiating an offer, repositioning for a bigger role, or building a personal brand that compounds.",
    deliverables: [
      { title: "Career strategy", body: "A clear plan for role targeting and positioning in the U.S. tech market." },
      { title: "Personal branding", body: "Sharpen how you present across résumé, LinkedIn and conversations." },
      { title: "Salary negotiation", body: "Frameworks and scripts to capture the full value of an offer." },
      { title: "Ongoing guidance", body: "A sounding board that knows the market and your goals." },
    ],
    steps: [
      { title: "Map", body: "Where you are, where you want to be, and the gap between." },
      { title: "Position", body: "Build the strategy and brand to get you there." },
      { title: "Execute", body: "Work the plan with regular 1:1 guidance." },
      { title: "Negotiate", body: "Close your next move for everything it's worth." },
    ],
    faqs: [
      { q: "Is this just interview prep?", a: "No — it's broader: strategy, positioning, branding and negotiation across your career." },
      { q: "How often do we meet?", a: "Cadence is set with you; most clients meet regularly through an active search." },
    ],
  },
  "employer-solutions": {
    icon: "grid",
    tagline: "Hire faster. Commit with confidence.",
    image: u("photo-1600880292089-90a7e086ee0c", 1600),
    chips: ["For employers", "Contract · C2H · Direct", "Replacement guarantee"],
    outcomes: [
      { value: "Vetted", label: "Finalists only" },
      { value: "Lower", label: "Hiring risk" },
      { value: "Faster", label: "Time-to-hire" },
    ],
    forWhom:
      "Engineering and talent leaders who need qualified technologists on contract, contract-to-hire or direct placement — without the résumé dump.",
    deliverables: [
      { title: "Sourcing + screening", body: "We find and pre-vet candidates matched to your stack and seniority." },
      { title: "Flexible engagement", body: "Contract, contract-to-hire or direct placement — scale without overhead." },
      { title: "Interview coordination", body: "Your hiring managers meet only qualified finalists." },
      { title: "Risk cover", body: "Replacement guarantees and trial periods on contract-to-hire." },
    ],
    steps: [
      { title: "Intake", body: "We align on role, stack, seniority and timeline." },
      { title: "Source", body: "We find and screen candidates against your bar." },
      { title: "Shortlist", body: "You interview a clean set of finalists, not a pile." },
      { title: "Place", body: "Onboard with replacement and trial-period cover." },
    ],
    faqs: [
      { q: "What's your guarantee?", a: "Replacement guarantees on placements and a trial period on contract-to-hire." },
      { q: "How fast can you deliver?", a: "We move quickly after intake; exact timing depends on role and seniority." },
    ],
  },
  "job-search-strategy": {
    icon: "chart",
    tagline: "Stop spraying applications. Start landing.",
    image: u("photo-1460925895917-afdab827c52f", 1600),
    chips: ["4–8 weeks", "Pipeline + outreach", "Weekly accountability"],
    outcomes: [
      { value: "1", label: "Focused target list" },
      { value: "Weekly", label: "Accountability" },
      { value: "Less", label: "Wasted effort" },
    ],
    forWhom:
      "Job seekers busy but not progressing — sending hundreds of applications with little to show, who need a system instead of spray-and-pray.",
    deliverables: [
      { title: "Target company list", body: "A focused, researched list worth your time — not everything that posts." },
      { title: "Outreach templates", body: "Messages that get replies from recruiters and hiring managers." },
      { title: "Application pipeline", body: "A tracked system so nothing falls through the cracks." },
      { title: "Weekly accountability", body: "Check-ins that keep momentum until the offer lands." },
    ],
    steps: [
      { title: "Target", body: "Build a focused list of companies and roles worth pursuing." },
      { title: "System", body: "Set up outreach templates and a tracked pipeline." },
      { title: "Execute", body: "Apply and reach out with intent, not volume." },
      { title: "Iterate", body: "Weekly review and adjustment until you land." },
    ],
    faqs: [
      { q: "Will you apply for me?", a: "We build the system and keep you accountable; you stay in the driver's seat for authenticity." },
      { q: "How is this different from coaching?", a: "It's tactical and search-focused — list, outreach, pipeline and weekly follow-through." },
    ],
  },
};

export type Service = {
  slug: string;
  title: string;
  summary: string;
  description: string;
};
