import { Card } from "@/src/components/ui/Card";
import type { Recommendation } from "../types/recommendation.types";

export function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  return <Card className="p-5"><div className="h-24 rounded-xl bg-surface" aria-hidden="true" /><p className="mt-4 text-xs font-bold uppercase tracking-[0.08em] text-brand">{recommendation.reason}</p><h2 className="mt-2 text-lg font-bold text-primary">{recommendation.name}</h2><p className="mt-2 text-sm text-secondary">{recommendation.description}</p><p className="mt-4 font-bold text-primary">${recommendation.price.toFixed(2)}</p></Card>;
}
