import type Decimal from 'decimal.js';
import { ExtractedPlanInfo, ValidityInfo } from '../interfaces';
import * as crypto from 'crypto';

/**
 * Extracts validity information from a data plan name
 * @param plan - The data plan object
 * @returns ValidityInfo object or null if validity cannot be determined
 */
export function extractValidity(itemName: string): ValidityInfo | undefined {
  if (!itemName) return;

  const name = itemName.toUpperCase();

  // First try to match explicit validity: "FOR X TIME_UNIT", "X TIME_UNIT", "2-Day"
  const explicitPattern =
    /(?:FOR\s+)?(\d+)[-\s]*(DAY|DAYS|WEEK|WEEKS|MONTH|MONTHS|YEAR|YEARS)/i;
  const explicitMatch = name.match(explicitPattern);

  if (explicitMatch) {
    const value = parseInt(explicitMatch[1], 10);
    const unit = explicitMatch[2].toLowerCase() as ValidityInfo['unit'];
    const totalDays = calculateTotalDays(value, unit);

    return {
      value,
      unit,
      totalDays,
      raw: explicitMatch[0].trim(),
    };
  }

  // Try to match implicit validity: "Monthly", "Weekly", "Daily", "Yearly"
  const implicitPattern = /(DAILY|WEEKLY|MONTHLY|YEARLY)/i;
  const implicitMatch = name.match(implicitPattern);

  if (implicitMatch) {
    const matched = implicitMatch[1].toLowerCase();
    const unitMap: Record<
      string,
      { value: number; unit: ValidityInfo['unit'] }
    > = {
      daily: { value: 1, unit: 'day' },
      weekly: { value: 1, unit: 'week' },
      monthly: { value: 1, unit: 'month' },
      yearly: { value: 1, unit: 'year' },
    };

    const mapping = unitMap[matched];
    const totalDays = calculateTotalDays(mapping.value, mapping.unit);

    return {
      value: mapping.value,
      unit: mapping.unit,
      totalDays,
      raw: implicitMatch[0].trim(),
    };
  }

  return;
}

function calculateTotalDays(value: number, unit: string): number {
  const unitMap: Record<string, number> = {
    day: 1,
    week: 7,
    month: 30, // Approximate
    year: 365,
  };

  const normalizedUnit = unit.toLowerCase().replace(/s$/, ''); // Remove plural 's'
  const multiplier =
    unitMap[normalizedUnit] || unitMap[unit.toLowerCase()] || 0;

  return value * multiplier;
}

export function normalizePlanName(input: string): string {
  if (!input) return '';

  // STEP 0a: Handle tabs - first tab becomes dash, rest become spaces
  let result = input.replace(/\t/g, (match, offset, string) => {
    const firstTabIndex = string.indexOf('\t');
    return offset === firstTabIndex ? ' - ' : ' ';
  });

  // STEP 0b: Remove leading/trailing quotes
  result = result.replace(/^["']|["']$/g, '');

  // Continue with remaining transformations
  return (
    result
      // STEP 0c: Remove generic "This Data" prefixes (smart) - supports decimals
      .replace(
        /^(?:this\s+data(?:\s+plan)?(?:\s+(?:gives|offers|provides))?)\s+(?=\d+(?:\.\d+)?(?:MB|GB)|N\d+|₦\d+)/i,
        '',
      )
      // STEP 1: Normalize compact catalog separators
      .replace(/([A-Za-z0-9])[_/](?=[A-Za-z0-9])/g, '$1 ')
      // STEP 1b: Add spaces around + used as a bundle component separator
      // e.g. "1GB+1GB YT" → "1GB + 1GB YT", "750MB+₦500Talk" → "750MB + ₦500Talk"
      .replace(/([A-Za-z0-9])\+([A-Za-z0-9₦])/g, '$1 + $2')
      // STEP 2: Expand UNL and UNLTD variants - but not "Unlimited"
      .replace(/\b([A-Za-z])?(?:UNLTD?)\b(?!imited)/gi, (match, before) => {
        const nextChar = result[result.indexOf(match) + match.length];
        const isFollowedByNumber = /\d/.test(nextChar);

        if (before && !isFollowedByNumber) return `${before} Unlimited`;
        if (isFollowedByNumber) return 'Unlimited ';
        return 'Unlimited';
      })
      // STEP 3: Separate duration when attached to symbols
      .replace(/([A-Za-z&])(\d+D)\b/g, '$1 $2')
      // STEP 4: Normalize duration units (optimized with single replacement)
      .replace(
        /\b(\d+)\s*(?:days?|d)\b/gi,
        (_, num) => `${num} Day${num === '1' ? '' : 's'}`,
      )
      // STEP 5: Normalize Nigerian currency
      .replace(/\bN(\d+)/g, '₦$1')
      // STEP 5b: Replace @ with " for " (price separator in Nigerian telco plan names)
      // If the number after @ has no ₦ prefix, add one — bare numbers here are always naira.
      // e.g. "1GB@₦350"      → "1GB for ₦350"      (₦ already present, pass through)
      //      "75GB@15,000"   → "75GB for ₦15,000"   (₦ injected)
      //      "1GB+1GB YT@₦600" → "1GB + 1GB YT for ₦600"
      .replace(
        /\s*@\s*(₦?)(\d)/g,
        (_, naira, digit) => ` for ${naira || '₦'}${digit}`,
      )
      // STEP 5c: Add space between a currency amount and a directly attached word
      // e.g. "₦500Talk" → "₦500 Talk", "₦100KTalk" → "₦100K Talk"
      // The [KkMm]? handles shorthand multipliers (100K = 100,000); {2,} avoids
      // splitting legitimate single-letter suffixes that are part of the number.
      .replace(/(₦[\d,]+[KkMm]?)([A-Za-z]{2,})/g, '$1 $2')
      // STEP 5d: Remove hyphen in number-duration compounds before dash-spacing fires
      // e.g. "1-day" → "1 day", "30-days" → "30 days", "2-month" → "2 month"
      .replace(/(\d+)-(days?|weeks?|months?|years?)\b/gi, '$1 $2')
      // STEP 6: Add space around dashes when attached to text/numbers
      .replace(/([A-Za-z0-9])-/g, '$1 -')
      .replace(/-([A-Za-z0-9])/g, '- $1')
      // STEP 6b: Remove leading dash and spaces
      .replace(/^\s*-\s*/, '')
      // STEP 7: Cleanup spacing (single operation)
      .replace(/\s{2,}/g, ' ')
      .trim()
  );
}

/**
 * Extracts the base operator name from a full operator name
 * E.g., "MTN Nigeria Data" -> "MTN"
 */
export function getBaseOperatorName(name: string): string {
  let baseName = name.trim();
  return baseName.split(' ')[0].toUpperCase();
}

const NETWORK_SORT_ORDER: Record<string, number> = {
  MTN: 1,
  AIRTEL: 2,
  GLO: 3,
  T2MOBILE: 4,
  SMILE: 5,
  SPECTRANET: 6,
  SWIFT: 7,
  IPNX: 8,
};

export function computeBillerSortOrder(category: string, name: string): number {
  if (category === 'AIRTIME' || category === 'MOBILE_DATA') {
    const upper = name.toUpperCase();
    for (const [network, order] of Object.entries(NETWORK_SORT_ORDER)) {
      if (upper.includes(network)) return order;
    }
    return Number.MAX_SAFE_INTEGER;
  }
  return 0;
}

export function generateBillSyncHash(
  data: ExtractedPlanInfo & { amount: Decimal; variationCode: string },
): string {
  const {
    amount,
    dataAllowanceValue,
    dataAllowanceUnit,
    validityValue,
    validityUnit,
    voiceMinutes,
    smsAllowance,
    variationCode,
  } = data;
  const value = `${amount}-${dataAllowanceValue || ''}-${dataAllowanceUnit || ''}-${validityValue || ''}-${validityUnit || ''}-${voiceMinutes || ''}-${smsAllowance || ''}-${variationCode}`;
  const hash = crypto.createHash('sha256').update(value).digest('hex');
  return hash;
}
