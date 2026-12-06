import { Prisma } from '@/generated/prisma/client';
import Decimal from 'decimal.js';

/**
 * Converts a kobo integer (as returned by Kuda and most Nigerian gateways)
 * to a naira Decimal suitable for storage.
 *
 * @example toNaira(200000) → Decimal('2000.00')
 * @example toNaira(50)     → Decimal('0.50')
 */
export function toNaira(kobo: number): Prisma.Decimal {
  return new Decimal(kobo).dividedBy(100);
}

/**
 * Converts a naira Decimal (as stored in the DB) to a kobo integer
 * for sending to gateways that require kobo.
 *
 * @example toKobo(new Decimal('2000.00')) → 200000
 */
export function toKobo(naira: Prisma.Decimal): number {
  return naira.times(100).toNumber();
}

const NAIRA_DP = 2;
const ROUNDING = Decimal.ROUND_HALF_UP;

/**
 * Normalizes a naira amount (number or Decimal) to a Prisma.Decimal
 * with exactly 2 decimal places. Use for providers that already return naira.
 *
 * @example normalizeNaira(300)        → Decimal('300.00')
 * @example normalizeNaira(99.999)     → Decimal('100.00')
 */
export function normalizeNaira(amount: number | Decimal): Prisma.Decimal {
  return new Decimal(amount.toString()).toDecimalPlaces(NAIRA_DP, ROUNDING);
}
