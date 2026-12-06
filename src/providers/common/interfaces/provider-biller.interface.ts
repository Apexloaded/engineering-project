import { BillCategoryType, ExternalProvider } from '@/generated/prisma/enums';
import { Decimal } from '@prisma/client/runtime/client';

export type ValidityUnit = 'hour' | 'day' | 'week' | 'month' | 'year';
export interface ValidityInfo {
  value: number;
  unit: ValidityUnit;
  totalDays: number;
  raw: string;
}

export interface DataAllowance {
  value: number;
  unit: 'MB' | 'GB' | 'TB';
  totalMB: number;
  raw: string;
  type?: 'anytime' | 'night' | 'offpeak' | 'social' | 'app-specific';
  apps?: string[]; // For app-specific data (e.g., YouTube, Facebook)
}

export interface VoiceMinutes {
  value: number;
  raw: string;
  type?: 'onnet' | 'offnet' | 'allnet' | 'international';
  destination?: string; // For international minutes (e.g., "USA", "Canada")
}

export interface ExtractedPlanInfo {
  dataAllowanceUnit?: string;
  dataAllowanceValue?: number;
  smsAllowance?: number;
  voiceMinutes?: number;
  validityUnit?: string;
  validityValue?: number;
  rawName: string;
}

export interface SmsAllowance {
  value: number;
  raw: string;
  type?: 'onnet' | 'offnet' | 'allnet';
}

export interface DataPlanInfo {
  data?: DataAllowance[];
  voice?: VoiceMinutes[];
  sms?: SmsAllowance[];
  validity?: ValidityInfo;
  rawName: string;
}

export interface PaginationOptions {
  page: number;
  size: number;
}

export interface ProviderBiller {
  name: string;
  code: string;
  shortCode?: string;
  logo: string;
  description?: string;
  category: BillCategoryType;
  isActive: boolean;
  syncHash: string; // For change detection during sync

  // Capabilities
  supportsLookup: boolean;
  supportsBills: boolean;
  requiresValidation: boolean;

  // Provider info
  provider: { name: ExternalProvider; id: string };
  providerBillerId: string;
  providerBillerCode?: string;

  // Provider's cost to us
  providerCommission: number;
  providerCommissionType: 'PERCENTAGE' | 'FIXED';
  providerCommissionCap?: number; // Max payout ceiling in NGN

  // Countries this provider serves
  country: {
    isoName: string;
    name: string;
  };

  // Pricing from provider
  // Authoritative (foreign)
  minSourceAmount?: number;
  maxSourceAmount?: number;
  currency?: string;

  // Order of display
  sortOrder?: number;

  // Bills (if any)
  bills?: ProviderBillerBills[];

  // Metadata
  metadata: any;
}

export interface IProviderBiller {
  name: string;
  code: string;
  logo: string;
  description?: string;
  category: 'AIRTIME' | 'MOBILE_DATA';

  // Capabilities
  supportsLookup: boolean;
  supportsVariation: boolean;
  requiresValidation: boolean;

  // Provider info
  provider: ExternalProvider;
  providerBillerId: string;
  providerBillerCode?: string;

  // Provider's cost to us
  providerCommission: number;
  providerCommissionType: 'PERCENTAGE' | 'FIXED';
  providerCommissionCap?: number; // Max payout ceiling in NGN

  // Countries this provider serves
  country: {
    isoName: string;
    name: string;
  };

  // Pricing from provider
  // Authoritative (foreign)
  minSourceAmount?: number;
  maxSourceAmount?: number;
  currency: string;

  // Order of display
  sortOrder?: number;

  // Variations (if any)
  variations?: ProviderBillerBills[];

  // Metadata
  metadata: any;
}

export type BillerVariantType =
  | 'DATA'
  | 'BUNDLE'
  | 'COMBO'
  | 'VTU'
  | 'PREPAID'
  | 'POSTPAID';
export interface ProviderBillerBills {
  providerVariationId: string;
  providerVariationCode: string;
  variationCode: string;
  name: string;
  type?: BillerVariantType;
  description?: string;
  isAmountFixed: boolean;
  amount: Decimal;
  currency: string;
  dataAllowanceUnit?: string;
  dataAllowanceValue?: number;
  syncHash: string;
  smsAllowance?: number;
  voiceMinutes?: number;
  validityUnit?: string;
  validityValue?: number;
  rawName: string;
  metadata?: any;
}
