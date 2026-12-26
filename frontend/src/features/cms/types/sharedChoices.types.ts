/** Wire types for `backend/app/features/shared_choices/router.py`. */

/** Extra price such as "1.00"; null for none. */
export type SharedChoice = { optionId: string; name: string; priceAdjustment: string | null };

/** A list of choices, such as the sauces, that many questions use. */
export type ChoiceList = {
  id: string;
  name: string;
  updatedAt: string;
  options: SharedChoice[];
  /** The questions on the current menu that use it. */
  uses: { productId: string; productName: string; title: string }[];
};

export type ChoiceListInput = {
  name: string;
  options: { optionId: string | null; name: string; priceAdjustment: string | null }[];
};
