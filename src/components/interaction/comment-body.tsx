import styles from "./comment-item.module.css";

type CommentBodyProps = {
  body: string;
  deletedAt: string | null;
  editedAt: string | null;
};

export function CommentBody({ body, deletedAt, editedAt }: CommentBodyProps) {
  if (deletedAt !== null) {
    return <p className={styles.deletedPlaceholder}>[comment deleted]</p>;
  }

  return (
    <p className={styles.body}>
      {body}
      {editedAt !== null && <span className={styles.editedIndicator}> (edited)</span>}
    </p>
  );
}