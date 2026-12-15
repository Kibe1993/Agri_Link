import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./button.module.css";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type CommonButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  "aria-label"?: string;
};

type ButtonAsButton = CommonButtonProps & {
  as?: "button";
  href?: never;
};

type ButtonAsLink = CommonButtonProps & {
  as: "link";
  href: string;
};

type ButtonProps = ButtonAsButton | ButtonAsLink;

export function Button(props: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    fullWidth = false,
    children,
    onClick,
    type = "button",
  } = props;

  const ariaLabel = props["aria-label"];
  const isDisabled = disabled || loading;

  const className = [
    styles.button,
    styles[variant],
    styles[size],
    fullWidth ? styles.fullWidth : "",
    isDisabled ? styles.disabled : "",
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      {loading && <Loader2 className={styles.spinner} aria-hidden="true" />}
      {children}
    </>
  );

  if (props.as === "link") {
    return (
      <Link
        href={props.href}
        className={className}
        aria-label={ariaLabel}
        aria-disabled={isDisabled || undefined}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={className}
      onClick={onClick}
      disabled={isDisabled}
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
    >
      {content}
    </button>
  );
}