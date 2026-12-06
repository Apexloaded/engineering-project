import { BillCategoryType } from '@/generated/prisma/enums';
import type Decimal from 'decimal.js';

const BILL_CATEGORY_CODES: Record<BillCategoryType, string> = {
  [BillCategoryType.AIRTIME]: 'BC-VTU',
  [BillCategoryType.MOBILE_DATA]: 'BC-DAT',
  [BillCategoryType.ELECTRICITY]: 'BC-ELE',
  [BillCategoryType.BETTING]: 'BC-BET',
  [BillCategoryType.CABLE_TV]: 'BC-CAB',
  [BillCategoryType.GIFT_CARD]: 'BC-GFTC',
  [BillCategoryType.SOLAR]: 'BC-SOL',
  [BillCategoryType.ESIM]: 'BC-ESM',
};

export function generateBillCode(
  name: string,
  category: BillCategoryType,
  isoCode?: string,
  variantTag?: string,
): string {
  const categoryCode = BILL_CATEGORY_CODES[category];
  const namePrefix = name.split(' ')[0];
  return `${categoryCode}-${namePrefix}${isoCode ? `-${isoCode}` : ''}${variantTag ? `-${variantTag}` : ''}`.toUpperCase();
}

/**
 * Formats a sequential, user-facing bill code.
 * @param billerCode  The parent biller's code (e.g., "BC-DAT-GLO-NG")
 * @param sequence    The 1-based ordinal for this bill under the biller
 * @returns           e.g., "BC-DAT-GLO-NG-01"
 */
export function formatSequentialBillCode(
  billerCode: string,
  sequence: number,
): string {
  return `${billerCode}-${String(sequence).padStart(3, '0')}`.toUpperCase();
}

/**
 * Maps known legacy/alternate brand names to their canonical equivalent.
 * To add a new alias, simply append an entry: { pattern: /regex/gi, canonical: 'Name' }
 */
const BRAND_ALIASES: { pattern: RegExp; canonical: string }[] = [
  { pattern: /\b(?:etisalat|9mobile)\b/gi, canonical: 'T2Mobile' },
  { pattern: /\b(?:KAEDC)\b/gi, canonical: 'KAEDCO' },
  { pattern: /\b(?:PHED)\b/gi, canonical: 'PHEDC' },
  // Add future renames here, e.g.:
  // { pattern: /\bairtel\b/gi, canonical: 'NewAirtelName' },
];

/**
 * Replaces any known brand aliases in `name` with their canonical names.
 * Matching is case-insensitive; the canonical casing is always applied.
 */
export function transformName(name: string): string {
  if (!name) return name;
  return BRAND_ALIASES.reduce(
    (result, { pattern, canonical }) => result.replace(pattern, canonical),
    name,
  );
}

/**
 * Generates a deterministic, human-readable code for a Bill variation.
 * This represents the bill's **identity** — same plan = same code regardless of provider.
 *
 * Format: {billerCode}-{amount}-{dataValue}{dataUnit}-{validityValue}{validityUnit}-{type}
 * Examples:
 *   BC-VTU-MTN-NG-500                        (airtime ₦500)
 *   BC-DAT-MTN-NG-300-1GB-30D-DATA           (1GB data, 30 days)
 *   BC-CAB-DSTV-NG-21000-BUNDLE              (DSTV ₦21,000 bundle)
 */
export function generateBillVariationCode(params: {
  billerCode: string;
  amount: Decimal;
  dataAllowanceValue?: number;
  dataAllowanceUnit?: string;
  validityValue?: number;
  validityUnit?: string;
  voiceMinutes?: number;
  smsAllowance?: number;
  variantTag?: string;
}): string {
  const parts = [params.billerCode];

  if (params.amount.toString() !== '0') {
    parts.push(params.amount.toString());
  }

  if (params.dataAllowanceValue && params.dataAllowanceUnit) {
    parts.push(`${params.dataAllowanceValue}${params.dataAllowanceUnit}`);
  }

  if (params.validityValue && params.validityUnit) {
    const unitShort = params.validityUnit
      .replace(/s$/i, '')
      .charAt(0)
      .toUpperCase();
    parts.push(`${params.validityValue}${unitShort}`);
  }

  if (params.voiceMinutes) {
    parts.push(`${params.voiceMinutes}V`);
  }

  if (params.smsAllowance) {
    parts.push(`${params.smsAllowance}S`);
  }

  if (params.variantTag) {
    parts.push(params.variantTag);
  }

  return parts.join('-').toUpperCase();
}

/**
 * Extracts a normalized, provider-agnostic variant tag from a product name.
 * Disambiguates products that share the same amount and validity but differ
 * in delivery method or add-on bouquet (e.g., Antenna vs Dish, or
 * Compact Plus vs Compact Plus + Xtraview).
 *
 * Normalizes across provider naming conventions:
 *   SafeHaven: "Nova (Antenna)", "Nova (Dish)"
 *   Kuda:      "DTT NOVA", "DTH NOVA", "COMPACT PLUS + XTRAVIEW"
 *
 * For compound add-ons (e.g., French Plus + Xtraview), all detected tags are
 * sorted alphabetically and joined with '-' to produce a deterministic code
 * regardless of the order they appear in the name.
 *
 * Returns undefined when no distinguishing variant is detected.
 */
export function extractVariantTag(name: string): string | undefined {
  if (!name) return name;
  const upper = name.toUpperCase();

  const tags: string[] = [];

  // Antenna / DTT (Digital Terrestrial Television)
  if (/\b(?:ANTENNA|DTT)\s+BASIC\b/.test(upper)) tags.push('ANTB');
  else if (/\b(?:ANTENNA|DTT)\s+CLASSIC\b/.test(upper)) tags.push('ANTC');
  else if (/\b(?:ANTENNA|DTT)\b/.test(upper)) tags.push('ANT');

  // Dish / DTH (Direct-To-Home) / Satellite
  if (/\bDISH\b|\bDTH\b|\bSATELLITE\b/.test(upper)) tags.push('DSH');

  // For DSTV HDPVR Plan
  if (/\bHDPVR\b/.test(upper)) tags.push('HDP');

  // For DSTV Stream Plan
  if (/\bSTREAM\b/.test(upper)) tags.push('STR');

  // For DSTV Plan with OTT
  if (/\bOTT\b/.test(upper)) tags.push('OTT');

  // For COMPACT DSTV plan
  if (/\bCOMPACT\b/.test(upper)) tags.push('COM');

  // For CONFAM DSTV plans
  if (/\bCONFAM\b/.test(upper)) tags.push('CON');

  // For PREMIUM DSTV plans
  if (/\bPREMIUM\b/.test(upper)) tags.push('PRE');

  // W/Afr / West Africa add-on
  if (/(?:\bWEST\s+|\bW\/)AFR(?:ICA)?\b/i.test(upper)) tags.push('WAF');

  // French add-ons — check specific variants before the generic catch-all
  if (/\bFRENCH\s+PLUS\b/.test(upper)) tags.push('FRP');
  else if (/\bFRENCH\s+TOUCH\b/.test(upper)) tags.push('FRT');
  else if (/\bFRENCH\s+11\b/.test(upper)) tags.push('FR11');
  else if (/\bFRENCH\s+CLS\b/.test(upper)) tags.push('FRNC');
  else if (/\bFRENCH\b/.test(upper)) tags.push('FRN');

  // Asian / Asia add-on bouquet
  if (/\bASIAN?\b/.test(upper)) tags.push('ASN');

  // Chinese add-on bouquet
  if (/\bCHINESE?\b/.test(upper)) tags.push('CHN');

  // Extraview / Xtraview add-on (also matches "ACCESS/EXTRAVIEW")
  if (/\b(?:EXTRA|XTRA)VIEW\b/.test(upper)) tags.push('XTV');

  // Great Wall bouquet
  if (/\bGREAT\s+WALL\b/.test(upper)) tags.push('GWL');

  // All Devices subscription tier (e.g. Showmax "Entertainment (All Devices)")
  if (/\bALL\s+DEVICES\b/.test(upper)) tags.push('ALL');

  // Mobile subscription tier (e.g. Showmax "Entertainment Mobile", "Premier League Mobile")
  // Only tag when NOT already tagged as All Devices, since All Devices supersedes Mobile
  if (/\bMOBILE\b/.test(upper) && !tags.includes('ALL')) tags.push('MOB');

  // For Guinea Bissau eSIM
  if (/\b(?:GUINEA\s+)?BISS?AU\b/.test(upper)) tags.push('GBS');

  // For only Guniea eSIM (to disambiguate from Guinea Bissau)
  if (/\bGUINEA\b/.test(upper) && !/\bBISS?AU\b/.test(upper)) tags.push('GUA');

  // For ASOLAR DEVICES (e.g. "ASOLAR DEVICES 1000WH") to disambiguate from regular solar products
  if (/\bASOLAR\s+DEVICES\b/.test(upper)) tags.push('ASD');

  // For ASOLAR (e.g. "ASOLAR 1000WH") to disambiguate from ASOLAR DEVICES products
  if (/\bASOLAR\b/.test(upper) && !/\bDEVICES\b/.test(upper)) tags.push('ASL');

  // For POSTPAID electricity products
  if (/\bPOSTPAID\b/.test(upper)) tags.push('POST');

  // For PREPAID electricity products
  if (/\bPREPAID\b/.test(upper)) tags.push('PRE');

  if (tags.length === 0) return undefined;
  tags.sort(); // alphabetical sort ensures deterministic compound tags
  return tags.join('-');
}
