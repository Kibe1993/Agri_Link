import Link from "next/link";
import styles from "./site-footer.module.css";

const FOOTER_SECTIONS = [
  {
    title: "Marketplace",
    links: [{ href: "/marketplace", label: "Browse products" }],
  },
  {
    title: "For sellers",
    links: [
      { href: "/dashboard/sell", label: "List a product" },
      { href: "/pricing", label: "Business packages" },
    ],
  },
  {
    title: "For buyers",
    links: [
      { href: "/buyer-requests", label: "Buyer requests" },
      { href: "/marketplace", label: "Find a product" },
    ],
  },
  {
    title: "Company",
    links: [{ href: "/about", label: "About AgriLink" }],
  },
  {
    title: "Help & support",
    links: [
      { href: "/help", label: "Help centre" },
      { href: "/contact", label: "Contact" },
      { href: "/safety", label: "Safety guidelines" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms of use" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className={styles.footer} data-consumer-shell="true">
      <div className={styles.inner}>
        <div className={styles.brandBlock}>
          <span className={styles.brandName}>AgriLink Kenya</span>
          <p className={styles.brandTagline}>
            A better market starts with a direct connection. Built for the people who grow, move and buy Kenya&apos;s food.
          </p>
          <span className={styles.locationNote}>Proudly rooted in Kenya</span>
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
          © {new Date().getFullYear()} AgriLink Kenya
        </span>
      </div>
    </footer>
  );
}
