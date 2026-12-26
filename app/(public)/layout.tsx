import Link from "next/link";
import { SmoothScroll, ScrollProgress } from "@/components/motion";
import { CustomCursor, PageReveal } from "@/components/fx";
import { SiteHeader } from "@/components/site-header";
import { CookieConsent } from "@/components/cookie-consent";
import { optionalProfile } from "@/lib/access";
import { getLocale } from "@/lib/i18n-server";
import { LanguageSwitcher } from "@/components/language-switcher";
import { site } from "@/lib/site";
import {
  Facebook,
  Instagram,
  TikTok,
  XIcon,
  Mail,
  Phone,
  Pin,
} from "@/components/icons";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, locale] = await Promise.all([optionalProfile(), getLocale()]);
  const account = profile
    ? { name: profile.full_name, role: profile.role }
    : null;
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: "https://aurevia.com",
    email: site.email,
    description: "US staffing & AI tech career consulting — recruitment, training and placement for the U.S. job market.",
    sameAs: [site.social.facebook, site.social.instagram, site.social.tiktok, site.social.x],
  };
  const siteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: "https://aurevia.com",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://aurevia.com/jobs?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };
  return (
    <SmoothScroll>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteLd) }} />
      <PageReveal />
      <CustomCursor />
      <ScrollProgress />
      <a href="#main-content" className="skip-link">Skip to content</a>
      <SiteHeader account={account} />
      <div id="main-content">{children}</div>
      <CookieConsent />
      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-top">
            <div>
              <p className="footer-tagline">{site.tagline}</p>
              <p className="footer-brand-note">
                {site.name} — US staffing &amp; AI tech career consulting. Smart
                recruitment, training and placement for the U.S. job market.
              </p>
              <div className="socials">
                <a href={site.social.facebook} aria-label="Facebook" target="_blank" rel="noopener noreferrer"><Facebook /></a>
                <a href={site.social.instagram} aria-label="Instagram" target="_blank" rel="noopener noreferrer"><Instagram /></a>
                <a href={site.social.tiktok} aria-label="TikTok" target="_blank" rel="noopener noreferrer"><TikTok /></a>
                <a href={site.social.x} aria-label="X" target="_blank" rel="noopener noreferrer"><XIcon /></a>
              </div>
            </div>
            <div className="footer-col">
              <h4>Contact</h4>
              <a href={`mailto:${site.email}`}><Mail style={{ display: "inline", marginRight: 8, verticalAlign: "-3px" }} />{site.email}</a>
              <a href={`tel:${site.phoneHref}`}><Phone style={{ display: "inline", marginRight: 8, verticalAlign: "-3px" }} />{site.phone}</a>
              <span className="line"><Pin style={{ display: "inline", marginRight: 8, verticalAlign: "-3px" }} />{site.location}</span>
            </div>
            <div className="footer-col">
              <h4>Explore</h4>
              <Link href="/jobs">Jobs</Link>
              <Link href="/services">Services</Link>
              <Link href="/employers">For Employers</Link>
              <Link href="/about">About us</Link>
              <Link href="/pricing">Pricing</Link>
              <Link href="/contact">Contact</Link>
            </div>
          </div>
          <div className="footer-bottom">
            <span>{site.copyright}</span>
            <nav className="footer-legal" aria-label="Legal">
              <Link href="/candidate-charter">Candidate Charter</Link>
              <Link href="/help">Help</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/login">Sign in</Link>
            </nav>
            <LanguageSwitcher current={locale} />
          </div>
        </div>
      </footer>
    </SmoothScroll>
  );
}
