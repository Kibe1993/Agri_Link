"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import styles from "./footer-links-accordion.module.css";

const SECTIONS = [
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
      { href: "/create", label: "List a product" },
      { href: "/profile", label: "My profile" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "For buyers",
    links: [
      { href: "/buyer-requests", label: "Post a buyer request" },
      { href: "/profile", label: "My profile" },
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

export function FooterLinksAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className={styles.accordion}>
      {SECTIONS.map((section, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={section.title} className={styles.section}>
            <button
              type="button"
              className={styles.header}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
            >
              <span className={styles.title}>{section.title}</span>
              <ChevronDown
                className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <ul className={styles.linkList}>
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={styles.link}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}