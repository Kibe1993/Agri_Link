import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getCategoryTree } from "@/services/category.service";
import { getCounties } from "@/services/profile.service";
import { ListingWizard } from "@/components/listing-wizard/wizard";
import type { CategoryTreeNode } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import styles from "./page.module.css";

export default async function SellPage() {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const [categoryTree, counties] = await Promise.all([
    getCategoryTree(),
    getCounties(),
  ]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Create a listing</h1>
        <p className={styles.subtitle}>
          Complete the steps below to list your product or service.
        </p>
      </header>
      <Suspense fallback={null}>
        <ListingWizard
          categoryTree={categoryTree as CategoryTreeNode[]}
          counties={counties as County[]}
        />
      </Suspense>
    </div>
  );
}