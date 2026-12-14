import Link from "next/link";
import { Leaf } from "lucide-react";
import styles from "./site-footer.module.css";

const FOOTER_SECTIONS = [
  {
    title: "Marketplace",
    links: [
      { href: "/marketplace", label: "Browse all" },
      { href: "/buyer-requests", label: "Buyer requests" },
      { href: "/marketplace?category=livestock", label: "Livestock" },
      { href: "/marketplace?category=crops", label: "Crops & produce" },
    ],
  },
  {
    title: "For sellers",
    links: [
      { href: "/dashboard/seller/listings/new", label: "List a product" },
      { href: "/dashboard/seller", label: "Seller dashboard" },
      { href: "/pricing", label: "Pricing" },
      { href: "/how-it-works", label: "How it works" },
    ],
  },
  {
    title: "For buyers",
    links: [
      { href: "/buyer-requests", label: "Post a buyer request" },
      { href: "/dashboard/buyer", label: "Buyer dashboard" },
      { href: "/safety", label: "Safety guidelines" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/help", label: "Help centre" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms of service" },
      { href: "/privacy", label: "Privacy policy" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brandBlock}>
          <div className={styles.brandRow}>
            <span className={styles.brandMark} aria-hidden="true">
              <Leaf className={styles.brandIcon} />
            </span>
            <span className={styles.brandName}>Agrilink Kenya</span>
          </div>
          <p className={styles.brandTagline}>
            Where agriculture meets opportunity. Connecting farmers, traders and buyers across all 47 counties.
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