import { BillCategoryType } from '@/generated/prisma/enums';

/**
 * Predefined amount ranges for open-amount categories (NGN).
 * Only categories where the user supplies a freeform amount at checkout
 * should carry a biller-level min/max range. Fixed-variation categories
 * (CABLE_TV, MOBILE_DATA, GIFT_CARD, ESIM) expose their prices through
 * individual Bill records and therefore have no biller-level range.
 */
const OPEN_AMOUNT_RANGES: Partial<
  Record<BillCategoryType, { minAmount: number; maxAmount: number }>
> = {
  [BillCategoryType.AIRTIME]: { minAmount: 50, maxAmount: 50000 },
  [BillCategoryType.ELECTRICITY]: { minAmount: 1000, maxAmount: 100000 },
  [BillCategoryType.BETTING]: { minAmount: 100, maxAmount: 500000 },
  [BillCategoryType.SOLAR]: { minAmount: 500, maxAmount: 50000 },
};

/**
 * Categories where the user supplies a freeform amount at checkout.
 * Fixed-variation categories are intentionally excluded.
 */
export const OPEN_AMOUNT_CATEGORIES = new Set<BillCategoryType>([
  BillCategoryType.AIRTIME,
  BillCategoryType.ELECTRICITY,
  BillCategoryType.BETTING,
  BillCategoryType.SOLAR,
]);

/**
 * Returns the biller-level min/max amount range for a given category.
 * Returns an empty object for fixed-variation categories (CABLE_TV,
 * MOBILE_DATA, GIFT_CARD, ESIM) since their prices live on Bill records.
 */
export function resolveBillerAmountRange(category: BillCategoryType): {
  minSourceAmount?: number;
  maxSourceAmount?: number;
} {
  if (!OPEN_AMOUNT_CATEGORIES.has(category)) return {};

  const range = OPEN_AMOUNT_RANGES[category];
  if (!range) return {};

  return { minSourceAmount: range.minAmount, maxSourceAmount: range.maxAmount };
}
