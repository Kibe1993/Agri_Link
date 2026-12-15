import { getWeights } from "@/services/recommendation-weight.service";
import { RecommendationWeightConfig } from "@/components/recommendation-weight-config";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function AdminRecommendationWeightsPage() {
  const weights = await getWeights();

  return (
    <div className={styles.page}>
      <PageHeader title="Recommendation Weights" />
      <p className={styles.note}>
        Configure the scoring weights used by the hybrid recommendation engine.
        Weights must sum to 100%.
      </p>
      <RecommendationWeightConfig initialWeights={weights} />
    </div>
  );
}