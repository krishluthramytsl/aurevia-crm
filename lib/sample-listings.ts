// Sample employers and jobs, shown on /jobs and /companies only while no real
// listings are published. All companies are fictional. Always render them with a
// visible "Sample" label and keep them out of JobPosting structured data, so
// nobody applies to a job that does not exist.
export type SampleCompany = {
  slug: string; name: string; industry: string; location: string; size: string;
  about: string; culture: string; benefits: string[];
};
export type SampleJob = {
  id: string; company: string; title: string; location: string;
  employment_type: "fulltime" | "contract" | "contract_to_hire";
  openings: number; pay: string; experience: string; sponsorship: string;
  summary: string; duties: string[]; skills: string[];
};

export const sampleCompanies: SampleCompany[] = [
  {
    slug: "brightmere-health", name: "Brightmere Health Systems", industry: "Healthcare technology", location: "Nashville, TN", size: "1,000–5,000 employees",
    about: "Brightmere builds patient scheduling and care-coordination software used by hospital groups across the Southeast. The engineering team is modernizing a decade-old platform into event-driven services on AWS.",
    culture: "Small product squads own their services end to end. Clinicians sit in on design reviews, and every release has a named on-call owner.",
    benefits: ["Medical, dental and vision from day one", "401(k) with 5% match", "20 days PTO", "Hybrid, three days in office"],
  },
  {
    slug: "quillstone-financial", name: "Quillstone Financial", industry: "Banking and payments", location: "Charlotte, NC", size: "5,000–10,000 employees",
    about: "Quillstone provides commercial lending and payment services to mid-sized businesses. Technology teams are focused on real-time fraud detection and moving core reporting to the cloud.",
    culture: "Structured and well documented. Teams plan quarterly, pair on risky changes, and keep Fridays free of meetings.",
    benefits: ["Annual performance bonus", "401(k) with 6% match", "Tuition support up to $8,000 a year", "16 weeks parental leave"],
  },
  {
    slug: "harrowgate-logistics", name: "Harrowgate Logistics Group", industry: "Supply chain and logistics", location: "Dallas, TX", size: "500–1,000 employees",
    about: "Harrowgate runs freight and warehouse operations in 14 states. Its in-house software group builds routing, tracking and warehouse tools used by 3,000 drivers and operators.",
    culture: "Practical and close to the users. New engineers spend their first week in a warehouse and on a delivery route.",
    benefits: ["Medical, dental and vision", "Quarterly profit sharing", "Relocation support", "Flexible start times"],
  },
  {
    slug: "nimbrel-cloud", name: "Nimbrel Cloud", industry: "Cloud infrastructure software", location: "Austin, TX", size: "200–500 employees",
    about: "Nimbrel makes cost and reliability tooling for companies running Kubernetes at scale. The product processes billions of metrics a day for customers in the U.S. and Europe.",
    culture: "Remote-first with written decisions. Engineers rotate through customer support twice a year.",
    benefits: ["Equity for every employee", "Remote anywhere in the U.S.", "$2,000 home office budget", "Four-week sabbatical after four years"],
  },
  {
    slug: "tessaline-retail", name: "Tessaline Retail", industry: "E-commerce", location: "Chicago, IL", size: "1,000–5,000 employees",
    about: "Tessaline is an online home-goods retailer with its own fulfilment network. Product teams work on search, checkout, personalization and the mobile apps.",
    culture: "Experiment-driven. Most product changes ship behind a test, and results are shared openly every week.",
    benefits: ["Medical, dental and vision", "401(k) with 4% match", "Employee discount", "Summer Fridays"],
  },
];

export const sampleJobs: SampleJob[] = [
  {
    id: "senior-java-engineer", company: "quillstone-financial", title: "Senior Java Engineer", location: "Charlotte, NC (Hybrid)", employment_type: "fulltime", openings: 2, pay: "$140,000 – $165,000 a year", experience: "6+ years", sponsorship: "H-1B transfer considered",
    summary: "Build the services behind a real-time payments platform handling several million transactions a day.",
    duties: ["Design and ship Spring Boot services with strict latency targets", "Move batch reporting jobs to Kafka-based streaming", "Review code and mentor two mid-level engineers"],
    skills: ["Java 21", "Spring Boot", "Kafka", "PostgreSQL", "AWS"],
  },
  {
    id: "data-engineer", company: "brightmere-health", title: "Data Engineer", location: "Nashville, TN (Hybrid)", employment_type: "contract_to_hire", openings: 1, pay: "$68 – $78 an hour", experience: "4+ years", sponsorship: "OPT and H-1B welcome",
    summary: "Own the pipelines that turn hospital scheduling data into reporting that clinicians rely on each morning.",
    duties: ["Build and monitor Airflow pipelines into Snowflake", "Model clean, tested datasets in dbt", "Work with compliance on HIPAA-safe data handling"],
    skills: ["Python", "SQL", "Snowflake", "dbt", "Airflow"],
  },
  {
    id: "react-frontend-developer", company: "tessaline-retail", title: "React Front-End Developer", location: "Chicago, IL (Hybrid)", employment_type: "contract", openings: 2, pay: "$60 – $72 an hour", experience: "3+ years", sponsorship: "OPT and CPT welcome",
    summary: "Improve search and checkout for a high-traffic store, with a focus on speed and accessibility.",
    duties: ["Build accessible components in React and TypeScript", "Run A/B tests with the product team", "Track and improve Core Web Vitals"],
    skills: ["React", "TypeScript", "Next.js", "GraphQL", "Playwright"],
  },
  {
    id: "site-reliability-engineer", company: "nimbrel-cloud", title: "Site Reliability Engineer", location: "Remote (U.S.)", employment_type: "fulltime", openings: 1, pay: "$150,000 – $180,000 a year", experience: "5+ years", sponsorship: "H-1B transfer considered",
    summary: "Keep a metrics platform fast and available across three AWS regions.",
    duties: ["Run and upgrade multi-region Kubernetes clusters", "Define service-level objectives with product teams", "Share a one-in-six on-call rotation"],
    skills: ["Kubernetes", "Terraform", "Go", "Prometheus", "AWS"],
  },
  {
    id: "machine-learning-engineer", company: "quillstone-financial", title: "Machine Learning Engineer, Fraud", location: "New York, NY (Hybrid)", employment_type: "fulltime", openings: 1, pay: "$165,000 – $195,000 a year", experience: "5+ years", sponsorship: "H-1B transfer considered",
    summary: "Train and serve the models that score payments for fraud before they settle.",
    duties: ["Take models from notebook to a low-latency scoring service", "Build features from streaming transaction data", "Monitor drift and explain decisions to risk teams"],
    skills: ["Python", "PyTorch", "Spark", "MLflow", "Feature stores"],
  },
  {
    id: "qa-automation-engineer", company: "harrowgate-logistics", title: "QA Automation Engineer", location: "Dallas, TX (On-site)", employment_type: "contract_to_hire", openings: 2, pay: "$52 – $62 an hour", experience: "3+ years", sponsorship: "OPT and H-1B welcome",
    summary: "Build the test suite for warehouse and driver apps used around the clock.",
    duties: ["Automate API and mobile regression tests", "Add quality gates to the release pipeline", "Test on real devices in a working warehouse"],
    skills: ["Cypress", "Appium", "Java or Python", "Postman", "GitHub Actions"],
  },
  {
    id: "devops-engineer", company: "brightmere-health", title: "DevOps Engineer", location: "Remote (U.S., Central time)", employment_type: "contract", openings: 1, pay: "$75 – $88 an hour", experience: "5+ years", sponsorship: "H-1B welcome",
    summary: "Move a hospital scheduling platform from virtual machines to containers without downtime.",
    duties: ["Containerize services and deploy them to EKS", "Write reusable Terraform modules", "Automate audit evidence for HIPAA controls"],
    skills: ["AWS", "EKS", "Terraform", "Jenkins", "Linux"],
  },
  {
    id: "product-designer", company: "nimbrel-cloud", title: "Senior Product Designer", location: "Austin, TX or Remote (U.S.)", employment_type: "fulltime", openings: 1, pay: "$130,000 – $155,000 a year", experience: "5+ years", sponsorship: "Not available for this role",
    summary: "Make dense infrastructure data easy to read for engineers under pressure.",
    duties: ["Lead design for alerting and cost dashboards", "Run research sessions with customer engineers", "Maintain the design system with front-end engineers"],
    skills: ["Figma", "Data visualization", "User research", "Design systems"],
  },
  {
    id: "cybersecurity-analyst", company: "harrowgate-logistics", title: "Cybersecurity Analyst", location: "Dallas, TX (Hybrid)", employment_type: "fulltime", openings: 1, pay: "$95,000 – $115,000 a year", experience: "2+ years", sponsorship: "OPT considered",
    summary: "Monitor and defend warehouse, fleet and office systems across 14 states.",
    duties: ["Investigate alerts and lead first response", "Run monthly vulnerability scans and track fixes", "Coach staff on phishing and access hygiene"],
    skills: ["Splunk", "Microsoft Defender", "Incident response", "Security+"],
  },
  {
    id: "business-analyst", company: "tessaline-retail", title: "Business Analyst, Fulfilment", location: "Chicago, IL (Hybrid)", employment_type: "contract", openings: 1, pay: "$48 – $58 an hour", experience: "3+ years", sponsorship: "OPT and CPT welcome",
    summary: "Connect warehouse operations and engineering on a new returns system.",
    duties: ["Gather requirements from fulfilment teams", "Write clear user stories and acceptance criteria", "Build weekly reporting in SQL and Tableau"],
    skills: ["SQL", "Tableau", "Jira", "Process mapping"],
  },
];

export const sampleCompany = (slug: string) => sampleCompanies.find((c) => c.slug === slug);
