import type { CommentAuthorSummary } from "@/types/interaction.types";
import styles from "./comment-item.module.css";

type CommentAuthorProps = {
  author: CommentAuthorSummary;
};

export function CommentAuthor({ author }: CommentAuthorProps) {
  const displayName = author.fullName ?? author.username ?? "Anonymous";
  const initials = displayName.charAt(0).toUpperCase();

  return (
    <div className={styles.author}>
      {author.profileImageUrl ? (
        <img
          src={author.profileImageUrl}
          alt={displayName}
          className={styles.avatar}
        />
      ) : (
        <span className={styles.avatarFallback}>{initials}</span>
      )}
      <div className={styles.authorInfo}>
        <span className={styles.authorName}>{displayName}</span>
        {author.username && <span className={styles.authorUsername}>@{author.username}</span>}
      </div>
    </div>
  );
}