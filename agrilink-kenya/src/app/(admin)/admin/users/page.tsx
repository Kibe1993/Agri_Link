import { getAdminUsers } from "@/services/admin.service";
import styles from "./page.module.css";

export default async function AdminUsersPage() {
  const users = await getAdminUsers();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Users</h1>

      {users.length === 0 ? (
        <p className={styles.empty}>No users found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Account type</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.full_name ?? "—"}</td>
                  <td>{user.email ?? "—"}</td>
                  <td>{user.phone_number ?? "—"}</td>
                  <td>{user.account_type}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${user.is_active ? styles.statusActive : styles.statusInactive}`}>
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>{new Date(user.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}