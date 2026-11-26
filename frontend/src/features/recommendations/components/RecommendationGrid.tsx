import { RecommendationCard } from "./RecommendationCard";
import type { Recommendation } from "../types/recommendation.types";

export function RecommendationGrid({ recommendations }: { recommendations: Recommendation[] }) {
  return <section aria-labelledby="recommendations-title"><h2 id="recommendations-title" className="text-2xl font-bold text-primary">You might also like</h2><div className="mt-4 grid gap-4 sm:grid-cols-3">{recommendations.map((recommendation) => <RecommendationCard key={recommendation.id} recommendation={recommendation} />)}</div></section>;
}
