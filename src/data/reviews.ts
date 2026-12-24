export interface Review {
  id: string;
  productId: string;
  userName: string;
  rating: number;
  title: string;
  text: string;
  date: string;
  photo?: string;
  verified: boolean;
}

/**
 * Synthetic seeded reviews have been removed.
 * Reviews are fetched from /api/v1/store/reviews/:productId.
 */
export function seedReviews(_productId: string): Review[] {
  return [];
}
