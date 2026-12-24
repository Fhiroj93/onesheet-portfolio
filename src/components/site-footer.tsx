import Link from "next/link";
import { contactLinks, site } from "@/config/site";

/** Every print carries the name of its printer somewhere at the bottom. */
export function SiteFooter() {
  return (
    <footer className="imprint">
      <p className="imprint-line">
        {site.name} is made by <a href={site.author.github}>{site.author.name}</a>. It is free, and its code is open to everyone.
      </p>
      <nav aria-label={`Find ${site.author.name}`}>
        <ul className="blocks">
          {contactLinks.map(({ label, href }) => (
            <li key={label}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="imprint-small">
        <a href={site.repo}>Source code</a>
        <a href={`${site.repo}/blob/main/LICENSE`}>MIT licence</a>
        <a href={`${site.repo}/issues`}>Report a problem</a>
        <Link href="/privacy">Privacy</Link>
        <span>© 2026 {site.author.brand}</span>
      </div>
    </footer>
  );
}
