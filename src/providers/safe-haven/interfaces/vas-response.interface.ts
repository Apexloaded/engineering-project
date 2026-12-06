export interface ISafeHavenVASService {
  __v: number;
  _id: string;
  name: string;
  identifier: 'AIRTIME' | 'DATA' | 'CABLETV' | 'UTILITY';
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISafeHavenVASServiceCategory {
  __v: number;
  _id: string;
  name: string;
  identifier: string;
  service: string;
  vendor: string;
  isFixedAmount: boolean;
  providerCommission?: {
    flatAmount: number;
    percentageAmount: number;
    minCap: number | null;
    maxCap: number | null;
  };
  description: string;
  logoUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISafeHavenVASProduct {
  validity?: string; // For data products, this represents the validity period of the data bundle (e.g., "30 days"). For airtime products, this field may be null or omitted.
  name: string; // For cable tv products, this represents the name of the channel or package.
  bundleCode: string;
  amount: number;
  duration?: string;
  isAmountFixed: boolean;
}

export interface ISafeHavenVASVerifyCustomerResponse {
  discoCode?: string;
  vendType?: string;
  meterNo?: string;
  minVendAmount?: number;
  maxVendAmount?: number;
  outstanding?: number;
  debtRepayment?: number;
  name?: string;
  address?: string;
  tariff?: string;
  tariffClass?: string;
  demandCategory?: string;
}

export interface ISafeHavenAccountBalanceResponse {
  accountNumber: string;
  accountName: string;
  availableBalance: number;
  ledgerBalance: number;
  currency: string;
}

export interface ISafeHavenVASBillTransaction {
  clientId: string;
  status: 'successful' | 'pending' | 'failed';
  reference: string;
  amount: number;
  id: string;
  utilityToken?: string;
  receiver: {
    number: string;
    distribution: string;
    vendType: string;
  };
  serviceCategoryId: {
    providerCommission: null;
    _id: string;
    name: string;
    identifier: string;
    service: {
      _id: string;
      name: string;
      identifier: string;
      description: string;
      createdAt: string;
      updatedAt: string;
      __v: number;
    };
    vendor: string;
    isFixedAmount: false;
    description: string;
    logoUrl: string;
    createdAt: string;
    updatedAt: string;
    __v: number;
  };
}
