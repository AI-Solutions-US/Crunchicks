import { mockService } from "@/src/lib/api/dataSource";
import { mockRecommendations } from "../data/mockRecommendations";

export async function getRecommendations() {
  return mockService(
    "recommendations.getRecommendations",
    () => mockRecommendations,
  );
}
