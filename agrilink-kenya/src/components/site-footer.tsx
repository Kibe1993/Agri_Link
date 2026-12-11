import Link from "next/link";
import styles from "./site-footer.module.css";

const FOOTER_SECTIONS = [
  {
    title: "Marketplace",
    links: [
      { href: "/marketplace", label: "Browse all" },
      { href: "/buyer-requests", label: "Buyer requests" },
      { href: "/dashboard/seller/listings/new", label: "List a product" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/safety", label: "Safety guidelines" },
      { href: "/pricing", label: "Pricing" },
      { href: "/help", label: "Help centre" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brandBlock}>
          <span className={styles.brandName}>Agrilink Kenya</span>
          <p className={styles.brandTagline}>
            Connecting farmers, traders and buyers across Kenya.
          </p>
        </div>
        <nav className={styles.linkGrid} aria-label="Footer">
          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title} className={styles.linkColumn}>
              <h2 className={styles.columnTitle}>{section.title}</h2>
              <ul className={styles.linkList}>
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={styles.footerLink}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className={styles.bottomBar}>
        <span className={styles.copyright}>
          © {new Date().getFullYear()} Agrilink Kenya
        </span>
      </div>
    </footer>
  );
}