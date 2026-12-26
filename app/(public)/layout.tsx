import Link from "next/link";
import { SmoothScroll, ScrollProgress } from "@/components/motion";
import { CustomCursor, PageReveal } from "@/components/fx";
import { SiteHeader } from "@/components/site-header";
import { CookieConsent } from "@/components/cookie-consent";
import { optionalProfile } from "@/lib/access";
import { getLocale } from "@/lib/i18n-server";
import { LanguageSwitcher } from "@/components/language-switcher";
import { site, nav } from "@/lib/site";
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
  return (
    <SmoothScroll>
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
              <h4>Navigation</h4>
              {nav.map((item) => (
                <Link key={item.href} href={item.href}>{item.label}</Link>
              ))}
              <Link href="/companies">Companies</Link>
              <Link href="/for-agencies">For agencies</Link>
              <Link href="/how-it-works">How it works</Link>
              <Link href="/pricing">Pricing</Link>
              <Link href="/help">Help</Link>
              <Link href="/candidate-charter">Candidate Charter</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/login">Sign in</Link>
            </div>
          </div>
          <div className="footer-bottom">
            <span>{site.copyright}</span>
            <LanguageSwitcher current={locale} />
          </div>
        </div>
      </footer>
    </SmoothScroll>
  );
}
