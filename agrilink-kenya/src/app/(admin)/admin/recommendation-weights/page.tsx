import { getWeights } from "@/services/recommendation-weight.service";
import { RecommendationWeightConfig } from "@/components/recommendation-weight-config";
import styles from "./page.module.css";

export default async function AdminRecommendationWeightsPage() {
  const weights = await getWeights();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Recommendation Weights</h1>
      <p className={styles.note}>
        Configure the scoring weights used by the hybrid recommendation engine.
        Weights must sum to 100%.
      </p>
      <RecommendationWeightConfig initialWeights={weights} />
    </div>
  );
}