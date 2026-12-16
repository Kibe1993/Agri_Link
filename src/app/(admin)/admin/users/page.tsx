import Link from "next/link";
import { Users } from "lucide-react";
import { getAdminUsers } from "@/services/admin.service";
import { AdminActionButton } from "@/components/admin/admin-action-button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await getAdminUsers();

  return (
    <div className={styles.page}>
      <PageHeader title="Users" />

      {users.length === 0 ? (
        <EmptyState icon={Users} title="No users" message="No users found." />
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <Link href={`/admin/users/${user.id}`} className={styles.userLink}>
                      {user.full_name ?? "—"}
                    </Link>
                  </td>
                  <td>{user.email ?? "—"}</td>
                  <td>{user.phone_number ?? "—"}</td>
                  <td>{user.account_type}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${user.is_active ? styles.statusActive : styles.statusInactive}`}>
                      {user.is_active ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td>{new Date(user.created_at).toLocaleDateString()}</td>
                  <td>
                    {user.is_active ? (
                      <AdminActionButton
                        label="Suspend"
                        apiPath={`/api/admin/users/${user.id}/suspend`}
                        variant="danger"
                        confirmMessage="Suspend this user?"
                      />
                    ) : (
                      <AdminActionButton
                        label="Reactivate"
                        apiPath={`/api/admin/users/${user.id}/reactivate`}
                        variant="primary"
                        confirmMessage="Reactivate this user?"
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}