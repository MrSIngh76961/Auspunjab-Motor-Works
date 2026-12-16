import { getPublishedReviews } from "@/lib/reviews/dal";

export async function getReviews() {
  return getPublishedReviews();
}
