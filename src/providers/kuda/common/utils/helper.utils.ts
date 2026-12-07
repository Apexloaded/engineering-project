const AIRTIME_NETWORK_SORT_ORDER = {
  MTN: 1,
  AIRTEL: 2,
  GLO: 3,
  T2MOBILE: 4,
  SMILE: 5,
  SPECTRANET: 6,
  SWIFT: 7,
  IPNX: 8,
} as const;

type AirtimeNetwork = keyof typeof AIRTIME_NETWORK_SORT_ORDER;

export function computeAirtimeSortOrder(kudaBillName: string): number {
  const network = inferAirtimeNetwork(kudaBillName);

  return network
    ? AIRTIME_NETWORK_SORT_ORDER[network]
    : Number.MAX_SAFE_INTEGER;
}

export function inferAirtimeNetwork(
  kudaBillName: string,
): AirtimeNetwork | undefined {
  const upper = kudaBillName.toUpperCase();

  if (upper.includes('MTN')) return 'MTN';
  if (upper.includes('AIRTEL')) return 'AIRTEL';
  if (upper.includes('GLO')) return 'GLO';
  if (upper.includes('T2MOBILE')) return 'T2MOBILE';
  if (upper.includes('SMILE')) return 'SMILE';
  if (upper.includes('SPECTRANET')) return 'SPECTRANET';
  if (upper.includes('IPNX')) return 'IPNX';

  return undefined;
}