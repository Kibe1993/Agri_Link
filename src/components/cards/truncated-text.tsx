"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import styles from "./truncated-text.module.css";

type Props = {
  text: string;
  href: string;
};

export function TruncatedText({ text, href }: Props) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    setIsTruncated(el.scrollHeight > el.clientHeight);
  }, [text]);

  return (
    <div className={styles.wrap}>
      <p ref={textRef} className={styles.text}>{text}</p>
      {isTruncated && (
        <Link href={href} className={styles.seeMore}>See more</Link>
      )}
    </div>
  );
}