import Link from "next/link";
import { getSession } from "@/services/auth.service";
import { getSupplierProducts } from "@/services/supplier.service";
import styles from "./page.module.css";

export default async function SupplierProductsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>My products</h1>
        <p className={styles.subtitle}>Complete your profile to manage products.</p>
      </div>
    );
  }

  const products = await getSupplierProducts(session);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>My products</h1>
        <Link href="/dashboard/sell" className={styles.cta}>Add product</Link>
      </div>

      {products.length === 0 ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>No products yet</h2>
          <p className={styles.emptyText}>
            List your first agricultural input — fertilisers, feeds, equipment, sprayers, or tools.
          </p>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th>Views</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td className={styles.productCell}>
                    <Link href={`/listings/${product.slug}`} className={styles.productLink}>
                      {product.title}
                    </Link>
                    <span className={styles.reference}>{product.reference}</span>
                  </td>
                  <td>{product.category_name || "—"}</td>
                  <td>KES {product.price.toLocaleString()}{product.price_unit ? `/${product.price_unit}` : ""}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`status_${product.status}`] ?? ""}`}>
                      {product.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td>{product.views_count}</td>
                  <td>{new Date(product.created_at).toLocaleDateString()}</td>
                  <td className={styles.actionsCell}>
                    <Link href={`/listings/${product.slug}`} className={styles.actionLink}>View</Link>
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