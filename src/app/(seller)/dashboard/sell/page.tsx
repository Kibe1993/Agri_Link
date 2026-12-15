import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getCategoryTree } from "@/services/category.service";
import { getCounties } from "@/services/profile.service";
import { ListingWizard } from "@/components/listing-wizard/wizard";
import type { ListingType } from "@/components/posting/listing-type-selector";
import type { CategoryTreeNode } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import styles from "./page.module.css";

const VALID_TYPES: ListingType[] = ["produce", "products", "services", "institutional"];

export default async function SellPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const params = await searchParams;
  const typeParam = typeof params.type === "string" ? params.type : undefined;
  const listingType = VALID_TYPES.includes(typeParam as ListingType)
    ? (typeParam as ListingType)
    : "produce";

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
          listingType={listingType}
        />
      </Suspense>
    </div>
  );
}